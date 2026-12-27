// What can be said about your own visit. Cloudflare tells every page which of its cities answered.
const cities: Record<string, string> = {
  BKK: 'Bangkok', CNX: 'Chiang Mai', SIN: 'Singapore', KUL: 'Kuala Lumpur', HKG: 'Hong Kong', TPE: 'Taipei',
  NRT: 'Tokyo', KIX: 'Osaka', ICN: 'Seoul', SGN: 'Ho Chi Minh City', HAN: 'Hanoi', RGN: 'Yangon', MNL: 'Manila',
  CGK: 'Jakarta', BOM: 'Mumbai', DEL: 'Delhi', MAA: 'Chennai', BLR: 'Bangalore', DXB: 'Dubai', SYD: 'Sydney',
  MEL: 'Melbourne', AKL: 'Auckland', LHR: 'London', MAN: 'Manchester', CDG: 'Paris', AMS: 'Amsterdam',
  FRA: 'Frankfurt', MUC: 'Munich', BER: 'Berlin', ZRH: 'Zurich', ARN: 'Stockholm', CPH: 'Copenhagen',
  HEL: 'Helsinki', OSL: 'Oslo', DUB: 'Dublin', MAD: 'Madrid', MXP: 'Milan', WAW: 'Warsaw', VIE: 'Vienna',
  EWR: 'Newark', IAD: 'Ashburn', BOS: 'Boston', ORD: 'Chicago', DFW: 'Dallas', ATL: 'Atlanta', MIA: 'Miami',
  DEN: 'Denver', SEA: 'Seattle', SJC: 'San Jose', SFO: 'San Francisco', LAX: 'Los Angeles', YYZ: 'Toronto',
  YVR: 'Vancouver', GRU: 'São Paulo',
}; // prettier-ignore

export interface Visit {
  city?: string;
  http?: string;
}

export function readTrace(trace: string): Visit {
  const get = (key: string) => trace.match(new RegExp(`^${key}=(.+)$`, 'm'))?.[1];
  const city = cities[get('colo') ?? ''];
  const http = get('http')?.toUpperCase();
  return { ...(city && { city }), ...(http && { http }) };
}

export function answer({ city }: Visit, ms: number): string {
  if (ms <= 0) return 'You asked for this page, and here it is.';
  const who = city ? `Cloudflare in ${city}` : 'it';
  return `You asked for this page, and ${who} answered in ${Math.max(1, Math.round(ms))} ms.`;
}
