import { buildAlertEmail } from '../../cloudflare-worker/alert-email.js';

const hosts = [
  {
    name: 'cloudrun-sg',
    platform: 'cloud-run',
    region: 'asia-southeast1',
    dashboard: 'https://console.cloud.google.com/run',
  },
  { name: 'northflank-us', platform: 'northflank', region: 'us-central' },
];
const up = { healthy: true, fail: 0, ok: 2 };
const down = { healthy: false, fail: 2, ok: 0 };
const now = new Date('2026-12-04T12:30:00Z');

describe('alert email', () => {
  test('a failover names the backup in the subject and shows each host with its status', () => {
    const mail = buildAlertEmail({
      serving: hosts[1],
      hosts,
      health: { 'cloudrun-sg': down, 'northflank-us': up },
      now,
    });
    expect(mail.subject).toBe('Failover: oakar.dev is on northflank-us');
    expect(mail.html).toContain('cloudrun-sg');
    expect(mail.html).toContain('northflank-us');
    expect(mail.html).toMatch(/Down/);
    expect(mail.html).toMatch(/Up/);
    expect(mail.html).toContain('https://console.cloud.google.com/run');
    expect(mail.html).toContain('https://oakar.dev');
  });

  test('shows the time in Bangkok', () => {
    const mail = buildAlertEmail({ serving: hosts[1], hosts, health: {}, now });
    expect(mail.html).toContain('19:30');
    expect(mail.text).toContain('19:30');
  });

  test('a recovery is marked resolved and says how long the primary was out', () => {
    const mail = buildAlertEmail({
      serving: hosts[0],
      hosts,
      health: {},
      now,
      since: '2026-12-04T11:48:00Z',
    });
    expect(mail.subject).toBe('Resolved: oakar.dev is back on cloudrun-sg');
    expect(mail.html).toContain('42 min');
    expect(mail.text).toContain('42 min');
  });

  test('every host down is an outage', () => {
    const mail = buildAlertEmail({
      serving: undefined,
      hosts,
      health: { 'cloudrun-sg': down, 'northflank-us': down },
      now,
    });
    expect(mail.subject).toBe('Outage: oakar.dev is down');
  });

  test('host names are escaped in the HTML', () => {
    const odd = [{ name: '<b>x</b>', platform: 'p', region: 'r' }];
    const mail = buildAlertEmail({ serving: odd[0], hosts: odd, health: {}, now });
    expect(mail.html).not.toContain('<b>x</b>');
    expect(mail.html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  test('has a plain text part for clients that block HTML', () => {
    const mail = buildAlertEmail({
      serving: hosts[1],
      hosts,
      health: { 'cloudrun-sg': down },
      now,
    });
    expect(mail.text).toContain('cloudrun-sg: down');
    expect(mail.text).toContain('northflank-us: up');
  });
});
