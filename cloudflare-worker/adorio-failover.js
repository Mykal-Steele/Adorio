import hostsFile from '../hosting/hosts.json' with { type: 'json' };
import { buildAlertEmail } from './alert-email.js';

// Hosts are tried in the order hosting/hosts.json lists them. Moving the app to
// another platform means editing that file and running `wrangler deploy`, not
// changing this code.
export const HOSTS = hostsFile.hosts.filter((host) => host.enabled !== false);

const HEALTH_PATH = '/api/health';
const KV_KEY = 'host-health';
// Which host was serving when the last alert went out, so each change of host
// sends one email instead of one every five minutes.
const ALERT_KEY = 'alert-state';
const ALERT_FROM = 'Adorio alerts <noreply@oakar.dev>';
const FAIL_THRESHOLD = 2;
const OK_THRESHOLD = 2;
// /api/coding/run runs real code through Piston and normal runs have taken 5.6-5.9s,
// over the normal budget. With 5s, a slow Java run counted as a host failure, so a
// couple of submissions could fail the whole domain over. 20s covers codingService.js's
// worst case with headroom and still fails over on a real outage.
const SLOW_PATHS = ['/api/coding/run'];
// Only these are sent to a second host after the first one timed out or answered
// 5xx. A POST that timed out may already have been saved, so sending it again could
// create it twice.
const RETRY_SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// plain startsWith would also give /api/coding/runaway the slow budget
const isSlowPath = (pathname) =>
  SLOW_PATHS.some((path) => pathname === path || pathname.startsWith(path + '/'));

// Two failures in a row take a host out, two good probes bring it back. Both
// counters stop at their threshold so a host that stays up (or down) produces the
// same state every time, and nothing is written to KV.
function nextHealth(entry = { healthy: true, fail: 0, ok: 0 }, passed) {
  if (passed) {
    const ok = Math.min(entry.ok + 1, OK_THRESHOLD);
    return { healthy: entry.healthy || ok >= OK_THRESHOLD, fail: 0, ok };
  }
  const fail = Math.min(entry.fail + 1, FAIL_THRESHOLD);
  return { healthy: entry.healthy && fail < FAIL_THRESHOLD, fail, ok: 0 };
}

// Edge cache for pages the app marks cacheable (prerendered pages, hashed build
// files). It saves Cloud Run egress, which Google bills from the first GB in Asia,
// and keeps those pages up when every host is down. The app decides what is
// cacheable through Cache-Control; nothing private, cookie-setting or uncached is
// stored.
// Pages live at most 10 minutes at the edge, so a deploy shows up even if the CI
// purge fails. Hashed build files change name every build, so they keep the
// app's year.
const PAGE_EDGE_SECONDS = 600;
// Next.js answers these with a different payload at the same URL (in-app
// navigation, prefetch), so they never touch the cache.
const NEXT_ROUTER_HEADERS = [
  'rsc',
  'next-router-state-tree',
  'next-router-prefetch',
  'next-router-segment-prefetch',
];

function isCacheableRequest(request) {
  if (request.method !== 'GET') return false;
  if (request.headers.has('authorization')) return false;
  if (NEXT_ROUTER_HEADERS.some((name) => request.headers.has(name))) return false;
  // the markdown copy for agents lives at the same URL (see src/proxy.ts)
  if ((request.headers.get('accept') ?? '').includes('text/markdown')) return false;
  return true;
}

// Returns the Cache-Control to store the response under, or null to not store it.
function edgeCacheControl(response) {
  if (response.status !== 200 || response.headers.has('set-cookie')) return null;
  const cc = (response.headers.get('cache-control') ?? '').toLowerCase();
  if (!cc || /private|no-store|no-cache/.test(cc)) return null;
  const seconds = (name) => Number(cc.match(new RegExp(`(?:^|[ ,])${name}=(\\d+)`))?.[1] ?? 0);
  const ttl = seconds('s-maxage') || (/public/.test(cc) ? seconds('max-age') : 0);
  if (ttl <= 0) return null;
  if (cc.includes('immutable')) return response.headers.get('cache-control');
  return `s-maxage=${Math.min(ttl, PAGE_EDGE_SECONDS)}`;
}

function withHeader(res, name, value) {
  const headers = new Headers(res.headers);
  headers.set(name, value);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

const sameHealth = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function withServedBy(res, name) {
  const headers = new Headers(res.headers);
  headers.set('X-Served-By', name);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function createWorker({
  hosts = HOSTS,
  fetchImpl = (...args) => fetch(...args),
  timeoutMs = 5000,
  slowTimeoutMs = 20000,
  // Long enough for a host that scales to zero to start (4 to 8s on Cloud Run).
  probeTimeoutMs = 10000,
  cache = globalThis.caches?.default ?? null,
} = {}) {
  async function readHealth(env) {
    try {
      return (await env.FAILOVER_STATE.get(KV_KEY, { type: 'json', cacheTtl: 60 })) ?? {};
    } catch {
      return {};
    }
  }

  async function writeHealth(env, health) {
    try {
      await env.FAILOVER_STATE.put(KV_KEY, JSON.stringify(health));
    } catch {
      // a failed KV write shouldn't break the request
    }
  }

  async function recordFailure(env, name) {
    const health = await readHealth(env);
    const next = nextHealth(health[name], false);
    if (!sameHealth(health[name], next)) await writeHealth(env, { ...health, [name]: next });
  }

  async function tryHost(host, request, url, limitMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), limitMs);
    try {
      const forwarded = new Request(host.origin + url.pathname + url.search, request.clone());
      return { response: await fetchImpl(forwarded, { signal: controller.signal }) };
    } catch {
      return { timedOut: controller.signal.aborted };
    } finally {
      clearTimeout(timer);
    }
  }

  const servingHost = (health) => hosts.find((host) => health[host.name]?.healthy !== false);

  async function sendAlert(env, message) {
    try {
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from: ALERT_FROM, to: [env.ALERT_EMAIL], ...message }),
        signal: AbortSignal.timeout(probeTimeoutMs),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Emails when the host serving traffic changes: a failover, a recovery, or
  // every host down. The first run only records the current host. A failed send
  // leaves the old state, so the next run tries again.
  async function checkAlert(env, health) {
    if (!env.RESEND_API_KEY || !env.ALERT_EMAIL) return;
    const serving = servingHost(health);
    const now = serving?.name ?? null;
    let last;
    try {
      last = await env.FAILOVER_STATE.get(ALERT_KEY, { type: 'json' });
    } catch {
      return;
    }
    if (last && last.serving === now) return;
    const at = new Date();
    if (last) {
      const message = buildAlertEmail({ serving, hosts, health, now: at, since: last.since });
      if (!(await sendAlert(env, message))) return;
    }
    try {
      await env.FAILOVER_STATE.put(
        ALERT_KEY,
        JSON.stringify({ serving: now, since: at.toISOString() }),
      );
    } catch {
      // the next run sends again, which beats missing the alert
    }
  }

  async function probe(host) {
    try {
      const res = await fetchImpl(host.origin + HEALTH_PATH, {
        signal: AbortSignal.timeout(probeTimeoutMs),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  return {
    async fetch(request, env, ctx) {
      let url;
      try {
        url = new URL(request.url);
      } catch {
        return new Response('Bad request', { status: 400 });
      }

      const useCache = Boolean(cache) && isCacheableRequest(request);
      // keyed by URL alone: the requests that get a different body at the same
      // URL never reach the cache
      const cacheKey = useCache ? new Request(url.toString()) : null;
      if (useCache) {
        const hit = await cache.match(cacheKey).catch(() => undefined);
        if (hit) {
          // cache.match adds the zone's browser TTL to Cache-Control, so hand the
          // browser the header the app sent instead
          const headers = new Headers(hit.headers);
          const original = headers.get('X-Origin-Cache-Control');
          if (original) headers.set('Cache-Control', original);
          headers.delete('X-Origin-Cache-Control');
          headers.set('X-Edge-Cache', 'HIT');
          return new Response(hit.body, { status: hit.status, headers });
        }
      }

      const health = await readHealth(env);
      const isUp = (host) => health[host.name]?.healthy !== false;
      // Hosts marked down still go at the end: if every healthy host fails too,
      // a stale health entry is a better bet than answering 502.
      const order = [...hosts.filter(isUp), ...hosts.filter((host) => !isUp(host))];
      const retrySafe = RETRY_SAFE_METHODS.has(request.method);
      const limitMs = isSlowPath(url.pathname) ? slowTimeoutMs : timeoutMs;

      for (const host of order) {
        const { response, timedOut } = await tryHost(host, request, url, limitMs);
        if (response && response.status < 500) {
          const served = withServedBy(response, host.name);
          const store = useCache ? edgeCacheControl(served) : null;
          if (!store) return served;
          const headers = new Headers(served.headers);
          headers.set('Cache-Control', store);
          headers.set('X-Origin-Cache-Control', served.headers.get('cache-control'));
          headers.delete('Vary');
          const [toCache, toBrowser] = served.body.tee();
          ctx.waitUntil(
            cache.put(cacheKey, new Response(toCache, { status: 200, headers })).catch(() => {}),
          );
          return withHeader(new Response(toBrowser, served), 'X-Edge-Cache', 'MISS');
        }
        ctx.waitUntil(recordFailure(env, host.name));
        if (response && !retrySafe) return withServedBy(response, host.name);
        if (timedOut && !retrySafe) return new Response('Gateway timeout', { status: 504 });
      }
      return new Response('Service temporarily unavailable', { status: 502 });
    },

    // Runs from the cron trigger in wrangler.toml, once per schedule network wide.
    // Health is only probed here, never on the request path: every colo caches its
    // own copy of FAILOVER_STATE, so probing per request multiplied KV writes and
    // blew through the free plan's 1,000 writes a day during an outage. The probe
    // also keeps hosts that scale to zero warm, since each one idles for up to 15
    // minutes after a request before it is shut down.
    async scheduled(event, env) {
      const health = await readHealth(env);
      const results = await Promise.all(hosts.map(probe));
      const next = Object.fromEntries(
        hosts.map((host, i) => [host.name, nextHealth(health[host.name], results[i])]),
      );
      if (hosts.some((host) => !sameHealth(health[host.name], next[host.name]))) {
        await writeHealth(env, next);
      }
      await checkAlert(env, next);
    },
  };
}

export default createWorker();
