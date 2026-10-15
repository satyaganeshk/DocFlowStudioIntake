// Small deterministic-ish helpers shared by every seed generator and by mockDb.
// No backend, no network — this is the entire "randomness" layer for the demo dataset.

let counter = 0;

export const genId = (prefix: string): string => {
  counter += 1;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${rand}`;
};

export const pickRandom = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const pickMany = <T>(arr: readonly T[], count: number): T[] => {
  const pool = [...arr];
  const result: T[] = [];
  while (pool.length && result.length < count) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
};

export const randomInt = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;

export const randomBool = (trueChance = 0.5): boolean => Math.random() < trueChance;

/** ISO date string `daysAgo` to `daysAgo - spread` days in the past. */
export const randomDateWithin = (maxDaysAgo: number, minDaysAgo = 0): string => {
  const days = randomInt(minDaysAgo, maxDaysAgo);
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

export const futureDate = (maxDaysAhead: number, minDaysAhead = 0): string => {
  const days = randomInt(minDaysAhead, maxDaysAhead);
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

/** Simulates real network latency so loading states/spinners still show. */
export const simulateLatency = (minMs = 250, maxMs = 650): Promise<void> => new Promise((resolve) => setTimeout(resolve, randomInt(minMs, maxMs)));

const base64Url = (value: string): string => btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** A structurally-valid (but unsigned) JWT so code that decodes a real access token's `exp`
 * claim — e.g. the page editor's auto-save-before-expiry timer — keeps working in the demo. */
export const makeFakeAccessToken = (subject: string, expiresInMinutes = 55): string => {
  const header = base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + expiresInMinutes * 60;
  const payload = base64Url(JSON.stringify({ sub: subject, exp }));
  return `${header}.${payload}.demo-signature`;
};
