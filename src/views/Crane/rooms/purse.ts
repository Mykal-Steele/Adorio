export interface Payment {
  does: 'top up' | 'send' | 'metro';
  amount: number;
  balance: number;
}

const order: Omit<Payment, 'balance'>[] = [
  { does: 'top up', amount: 50 },
  { does: 'send', amount: -20 },
  { does: 'metro', amount: -30 },
];

// What the wallet goes through, one press at a time. It ends where it started, so it can go on.
export function cityDay(balance = 100) {
  let i = 0;
  return {
    next(): Payment {
      const step = order[i++ % order.length];
      balance += step.amount;
      return { ...step, balance };
    },
  };
}
