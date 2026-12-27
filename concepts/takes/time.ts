// The sums behind the page. Times are in milliseconds unless the name says otherwise.

const five = 5 * 60 * 1000;

// Seconds until the next check of the server, which runs at :00, :05, :10 and so on
export const nextCheck = (now: number) => Math.ceil((five - (now % five)) / 1000);

const june = Date.parse('2027-06-01T00:00:00+07:00');
const day = 24 * 60 * 60 * 1000;
export const daysUntil = (now: number) => Math.max(0, Math.ceil((june - now) / day));

export const since = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Clicks that come close together leave as one
export class Gather {
  private n = 0;
  private last = 0;
  constructor(
    private wait: number,
    private send: (clicks: number) => void,
  ) {}
  click(t: number) {
    this.n++;
    this.last = t;
  }
  tick(t: number) {
    if (!this.n || t - this.last < this.wait) return;
    this.send(this.n);
    this.n = 0;
  }
}

export const think = { stockfish: 30, cognimax: 4400 };
export const moves = (ms: number) => ({
  stockfish: Math.floor(Math.min(ms, think.cognimax) / think.stockfish),
  cognimax: ms >= think.cognimax ? 1 : 0,
});

// How wide the letters of a time are, 50 to 150: every ten times longer is a step wider
const most = Math.log10(57_800_000);
export const wide = (seconds: number) =>
  seconds <= 0.05
    ? 50
    : Math.round(50 + 100 * Math.min(1, Math.max(0, (Math.log10(seconds) + 1.3) / (most + 1.3))));
