# Hosting

`hosts.json` is the list of places the app runs. The Cloudflare Worker in `cloudflare-worker/` sends each request to the first host on the list that is up, and moves down the list when one fails. Responses from a host carry an `X-Served-By` header with that host's name. The Worker's own 502 and 504 errors don't.

Every host runs the same Docker image and answers `GET /api/health` with 200 when it can serve traffic.

## Move to a new host or add one

1. Run the image on the new platform with the same env vars.
2. Check `https://<new origin>/api/health` answers 200.
3. Add it to `hosts.json`. Order is priority: first is the primary.
4. Deploy the Worker: `cd cloudflare-worker && npx wrangler deploy`.

To take a host out for a while, set `"enabled": false` on it and deploy the Worker again.

## How failover works

- Two failed requests or health checks in a row mark a host down. Two good health checks bring it back.
- A cron trigger checks `/api/health` on every host every 5 minutes. This also keeps hosts that scale to zero (Cloud Run) from going cold, because they stay up for up to 15 minutes after a request.
- A GET that times out or gets a 5xx is tried on the next host. A POST, PUT, PATCH or DELETE is only sent to the next host if the first one refused the connection. If it timed out it may already have been saved, so the visitor gets a 504 instead of a duplicate.
- If every host is marked down, the Worker still tries them all in order before answering 502.

## Edge cache

The Worker keeps responses the app marks cacheable in Cloudflare's cache, so repeat visits don't reach Cloud Run (whose egress Google bills from the first GB in Asia), and those pages still load when every host is down. Responses carry `X-Edge-Cache: HIT` or `MISS`.

- Cached: 200 responses with `s-maxage`, or `public` with `max-age`, and no `Set-Cookie`. In practice the prerendered pages, `llms.txt` and the hashed files in `/_next/static/`.
- Never cached: anything `private`, `no-store` or `no-cache`, responses without a cache header (the API, `/social`), POSTs, errors, requests with `Authorization`, in-app navigation (`RSC` and `Next-Router-*` headers) and the markdown copy for agents.
- Pages stay at the edge for 10 minutes at most, so a deploy shows up on its own. Hashed build files keep the app's one year, because each build gives them new names. CI's Purge Everything also clears the cache.

## Alerts

When the host serving traffic changes, the Worker's cron run emails `ALERT_EMAIL` (set in `cloudflare-worker/wrangler.toml`) through Resend:

- "Adorio failed over to <host>" when the primary goes down.
- "Adorio is back on <host>" when the primary is healthy again.
- "Adorio is down" when every host fails its health check.

It sends one email per change, not one per run. If Resend fails, the next run tries again. The Worker needs the secret `RESEND_API_KEY` (`npx wrangler secret put RESEND_API_KEY`). Without it, failover still works and no email is sent.

## Cloud Run (primary)

Service `adorio` in project `adorio`, region `asia-southeast1` (Singapore, next to the MongoDB Atlas cluster). CI deploys a new image on every push to main and leaves the rest of the service config alone. It was set up with:

```bash
gcloud run deploy adorio --project adorio --region asia-southeast1 \
  --image asia-southeast1-docker.pkg.dev/adorio/adorio/adorio:<tag> \
  --service-account adorio-run@adorio.iam.gserviceaccount.com \
  --cpu 1 --memory 512Mi --min-instances 0 --max-instances 1 --concurrency 80 \
  --cpu-boost --cpu-throttling --port 8080 --allow-unauthenticated \
  --set-secrets /secrets/adorio/env=adorio-env:latest \
  --startup-probe httpGet.path=/api/health,httpGet.port=8080,periodSeconds=2,timeoutSeconds=2,failureThreshold=60
```

- **Env vars** live in one Secret Manager secret, `adorio-env`, mounted as a file. `scripts/hosting/load-env.sh` exports it when the container starts. To change a value, write the full env as JSON, run it through `scripts/hosting/to-env-file.mjs`, add it as a new secret version, then redeploy so a new instance reads it.
- **Startup probe:** Cloud Run only gives the container CPU during a request or before the startup probe passes. The probe must hit `/api/health`, or the Node processes behind Nginx barely start and the app answers 502.
- **Scale to zero:** the Worker's 5 minute health check keeps the instance warm, so visitors rarely hit a cold start (4 to 8 s). Timers inside the backend don't run between requests.
- **Max 1 instance** caps the cost and keeps in-memory state (rate limits, analytics counters) in one place.
