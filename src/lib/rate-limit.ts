import { isIP } from "node:net";

type Entry = { n: number; until: number; touched: number };

type Options = {
  maxEntries?: number;
  windowMs?: number;
  maxAttempts?: number;
  now?: () => number;
};

export class RateLimiter {
  private readonly entries = new Map<string, Entry>();
  private readonly maxEntries: number;
  private readonly windowMs: number;
  private readonly maxAttempts: number;
  private readonly now: () => number;

  constructor(options: Options = {}) {
    this.maxEntries = options.maxEntries ?? 10_000;
    this.windowMs = options.windowMs ?? 900_000;
    this.maxAttempts = options.maxAttempts ?? 10;
    this.now = options.now ?? Date.now;
  }

  get size() {
    this.prune();
    return this.entries.size;
  }

  has(key: string) {
    this.prune();
    return this.entries.has(key);
  }

  allowed(key: string) {
    this.prune();
    return (this.entries.get(key)?.n ?? 0) < this.maxAttempts;
  }

  reserve(key: string): ((success: boolean) => void) | null {
    const now = this.now();
    this.prune(now);
    const previous = this.entries.get(key);
    if ((previous?.n ?? 0) >= this.maxAttempts) return null;
    const observed = previous?.n ?? 0;
    const until = previous?.until ?? now + this.windowMs;
    this.entries.set(key, { n: observed + 1, until, touched: now });
    let settled = false;
    return (success: boolean) => {
      if (settled) return;
      settled = true;
      const current = this.entries.get(key);
      if (!current || current.until !== until) return;
      if (success) {
        if (current.n <= 1) this.entries.delete(key);
        else this.entries.set(key, { ...current, n: current.n - 1 });
      }
    };
  }

  hit(key: string) {
    const now = this.now();
    this.prune(now);
    const previous = this.entries.get(key);
    const entry = previous && previous.until > now
      ? { n: previous.n + 1, until: previous.until, touched: now }
      : { n: 1, until: now + this.windowMs, touched: now };
    if (!this.entries.has(key) && this.entries.size >= this.maxEntries) {
      const oldest = [...this.entries.entries()].sort((a, b) => a[1].touched - b[1].touched)[0]?.[0];
      if (oldest) this.entries.delete(oldest);
    }
    this.entries.set(key, entry);
    return entry.n;
  }

  clear(key: string, observedAttempts?: number) {
    const current = this.entries.get(key);
    if (observedAttempts === undefined || current?.n === observedAttempts)
      this.entries.delete(key);
  }

  attempts(key: string) {
    this.prune();
    return this.entries.get(key)?.n ?? 0;
  }

  private prune(now = this.now()) {
    for (const [key, entry] of this.entries) if (entry.until <= now) this.entries.delete(key);
  }
}

export function authRateLimitKey(
  request: { headers: { get(name: string): string | null } },
  trustedProxy: boolean,
  email?: string,
) {
  const normalizedEmail = email?.trim().toLowerCase();
  if (normalizedEmail) return `account:${normalizedEmail}`;
  if (!trustedProxy) return null;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  return isIP(forwarded) ? `ip:${forwarded}` : null;
}
