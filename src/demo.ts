export type DemoTransfer = {
  reference: string;
  amount: number;
  expiresAt: number;
  state: 'pending' | 'claimed' | 'refunded';
};

const STARTING_BALANCE = 1000;
const REFERENCE_PATTERN = /^demo-[a-z0-9-]{8,64}$/;

export function parseCredits(text: string): number | null {
  const value = text.trim();
  if (!/^[1-9]\d{0,3}$/.test(value)) return null;
  const credits = Number(value);
  return credits <= STARTING_BALANCE ? credits : null;
}

export function readReference(text: string, pageUrl: string): string | null {
  const value = text.trim();
  if (REFERENCE_PATTERN.test(value)) return value;
  try {
    const candidate = new URL(value);
    const page = new URL(pageUrl);
    if (candidate.origin !== page.origin || candidate.pathname !== page.pathname ||
        candidate.search !== page.search || candidate.username || candidate.password) return null;
    const ref = candidate.hash.startsWith('#demo=') ? candidate.hash.slice(6) : '';
    return REFERENCE_PATTERN.test(ref) ? ref : null;
  } catch {
    return null;
  }
}

export function createDemoLedger(now: () => number, makeReference: () => string) {
  const transfers = new Map<string, DemoTransfer>();
  let credits = STARTING_BALANCE;

  function active(reference: string) {
    const transfer = transfers.get(reference);
    if (!transfer) throw new Error('Transfer not found in this preview.');
    if (transfer.state !== 'pending') throw new Error('Transfer was already settled.');
    return transfer;
  }

  function create(amount: number, duration: number) {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > credits) {
      throw new Error('Amount is outside your demo balance.');
    }
    if (!Number.isSafeInteger(duration) || duration < 1 || duration > 3600) {
      throw new Error('Invalid demo duration.');
    }
    const reference = makeReference();
    if (!REFERENCE_PATTERN.test(reference) || transfers.has(reference)) {
      throw new Error('Could not create a unique demo reference.');
    }
    const transfer: DemoTransfer = { reference, amount, expiresAt: now() + duration * 1000, state: 'pending' };
    transfers.set(reference, transfer);
    credits -= amount;
    return { ...transfer };
  }

  function claim(reference: string) {
    const transfer = active(reference);
    if (now() >= transfer.expiresAt) throw new Error('Transfer expired. Use refund instead.');
    transfer.state = 'claimed';
    return { ...transfer };
  }

  function refund(reference: string) {
    const transfer = active(reference);
    if (now() < transfer.expiresAt) throw new Error('Please wait until this transfer expires.');
    transfer.state = 'refunded';
    credits += transfer.amount;
    return { ...transfer };
  }

  return {
    create, claim, refund,
    balance: () => credits,
    list: () => Array.from(transfers.values(), transfer => ({ ...transfer })).reverse(),
  };
}
