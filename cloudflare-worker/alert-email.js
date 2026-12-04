// The email the failover Worker sends when the host serving oakar.dev changes.
// Email clients ignore <style> blocks and most modern CSS, so the layout is
// tables with inline styles. The logo lives on R2, not on the site, so it still
// loads when every host is down.

const SITE = 'https://oakar.dev';
const LOGO = 'https://files.oakar.dev/email/adorio-mark.png';

const KINDS = {
  failover: { label: 'Failover', fg: '#92400e', bg: '#fef3c7' },
  outage: { label: 'Outage', fg: '#991b1b', bg: '#fee2e2' },
  resolved: { label: 'Resolved', fg: '#166534', bg: '#dcfce7' },
};

const PLATFORMS = { 'cloud-run': 'Google Cloud Run', northflank: 'Northflank' };
const REGIONS = {
  'asia-southeast1': 'Singapore',
  'asia-southeast3': 'Bangkok',
  'us-central': 'US Central',
};
const platformName = (host) => PLATFORMS[host.platform] ?? host.platform;

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const bangkokTime = (date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date) + ' (Bangkok)';

function duration(fromIso, now) {
  const minutes = Math.max(1, Math.round((now - new Date(fromIso)) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

function content({ serving, primary, since, now }) {
  if (!serving) {
    return {
      kind: 'outage',
      subject: 'Outage: oakar.dev is down',
      heading: 'oakar.dev is down',
      body: 'Every host failed its health check, so visitors are getting errors. You’ll get another email as soon as one of them is back.',
    };
  }
  if (serving.name === primary.name) {
    const out = since ? ` Traffic was on the backup for ${duration(since, now)}.` : '';
    return {
      kind: 'resolved',
      subject: `Resolved: oakar.dev is back on ${primary.name}`,
      heading: `${primary.name} is serving traffic again`,
      body: `It passed two health checks in a row, so the Worker moved visitors back.${out}`,
    };
  }
  return {
    kind: 'failover',
    subject: `Failover: oakar.dev is on ${serving.name}`,
    heading: `Visitors are being served by ${serving.name}`,
    body: `${primary.name} failed two health checks in a row, so the Worker moved traffic to ${serving.name}. The site is up, but it may be slower until ${primary.name} recovers. You’ll get another email when it does.`,
  };
}

function hostRow(host, { primary, serving, health }) {
  const isDown = health[host.name]?.healthy === false;
  const dot = isDown ? '#dc2626' : '#16a34a';
  const notes = [
    host.name === primary.name ? 'Primary' : 'Backup',
    host.name === serving?.name ? 'serving now' : null,
  ]
    .filter(Boolean)
    .join(', ');
  const where = [platformName(host), REGIONS[host.region] ?? host.region]
    .filter(Boolean)
    .join(' · ');
  return `
              <tr>
                <td style="padding:12px 0;border-top:1px solid #ececec;">
                  <div style="font-size:14px;font-weight:600;color:#1c1917;">${esc(host.name)}</div>
                  <div style="font-size:13px;color:#78716c;margin-top:2px;">${esc(where)}${where ? ' · ' : ''}${esc(notes)}</div>
                </td>
                <td align="right" style="padding:12px 0;border-top:1px solid #ececec;white-space:nowrap;font-size:14px;color:#1c1917;">
                  <span style="display:inline-block;width:8px;height:8px;border-radius:4px;background:${dot};margin-right:6px;vertical-align:middle;"></span>${isDown ? 'Down' : 'Up'}
                </td>
              </tr>`;
}

function button(href, label, solid) {
  const style = solid
    ? 'background:#2b2723;color:#ffffff;border:1px solid #2b2723;'
    : 'background:#ffffff;color:#1c1917;border:1px solid #d6d3d1;';
  return `<a href="${esc(href)}" style="${style}display:inline-block;padding:10px 16px;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;margin:0 8px 8px 0;">${esc(label)}</a>`;
}

export function buildAlertEmail({ serving, hosts, health, now = new Date(), since }) {
  const primary = hosts[0];
  const { kind, subject, heading, body } = content({ serving, primary, since, now });
  const badge = KINDS[kind];
  const when = bangkokTime(now);
  const ctx = { primary, serving, health };

  const buttons = [
    button(SITE, 'Open oakar.dev', true),
    ...hosts
      .filter((host) => host.dashboard)
      .map((host) => button(host.dashboard, platformName(host) ?? host.name, false)),
  ].join('');

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${esc(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;">${esc(body)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
            <tr>
              <td style="padding:0 4px 16px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;"><img src="${LOGO}" width="32" height="32" alt="Adorio" style="display:block;border:0;border-radius:7px;"></td>
                    <td style="vertical-align:middle;padding-left:10px;font-size:15px;font-weight:600;color:#1c1917;">Adorio</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border:1px solid #e7e5e4;border-radius:12px;padding:28px;">
                <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${badge.bg};color:${badge.fg};font-size:13px;font-weight:600;">${badge.label}</span>
                <h1 style="margin:14px 0 8px;font-size:20px;line-height:28px;font-weight:600;color:#1c1917;">${esc(heading)}</h1>
                <p style="margin:0;font-size:15px;line-height:23px;color:#44403c;">${esc(body)}</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;">${hosts.map((host) => hostRow(host, ctx)).join('')}
                  <tr>
                    <td colspan="2" style="padding:12px 0 0;border-top:1px solid #ececec;font-size:13px;color:#78716c;">Detected ${esc(when)}</td>
                  </tr>
                </table>
                <div style="margin-top:24px;">${buttons}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 4px 0;font-size:12px;line-height:18px;color:#a8a29e;">
                Sent by the adorio-failover Worker, which checks every host every 5 minutes. You get one email when the serving host changes.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${badge.label}: ${heading}`,
    '',
    body,
    '',
    ...hosts.map((host) => `${host.name}: ${health[host.name]?.healthy === false ? 'down' : 'up'}`),
    '',
    `Detected ${when}`,
    SITE,
  ].join('\n');

  return { subject, html, text };
}
