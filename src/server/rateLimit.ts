interface Bucket {
  timestamps: number[];
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  check(
    key: string,
    maxPerMin: number,
    maxPerHour: number,
    now = Date.now()
  ): { allowed: boolean; retryAfterSec: number; remainingMin: number } {
    const oneHourAgo = now - 3_600_000;
    const oneMinAgo = now - 60_000;

    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { timestamps: [] };
      this.buckets.set(key, bucket);
    }

    bucket.timestamps = bucket.timestamps.filter((t) => t > oneHourAgo);

    const lastMinCount = bucket.timestamps.filter((t) => t > oneMinAgo).length;
    if (lastMinCount >= maxPerMin) {
      const oldestInMin = bucket.timestamps.find((t) => t > oneMinAgo) ?? now;
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((oldestInMin + 60_000 - now) / 1000)),
        remainingMin: 0,
      };
    }

    if (bucket.timestamps.length >= maxPerHour) {
      const oldest = bucket.timestamps[0] ?? now;
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((oldest + 3_600_000 - now) / 1000)),
        remainingMin: 0,
      };
    }

    bucket.timestamps.push(now);

    // Opportunistic cleanup so map cannot grow unbounded
    if (this.buckets.size > 1000) {
      for (const [k, v] of this.buckets.entries()) {
        if (v.timestamps.every((t) => t <= oneHourAgo)) {
          this.buckets.delete(k);
        }
      }
    }

    return {
      allowed: true,
      retryAfterSec: 0,
      remainingMin: Math.max(0, maxPerMin - lastMinCount - 1),
    };
  }
}

export class ConcurrencyGuard {
  private active = 0;

  constructor(private readonly maxConcurrent: number) {}

  tryAcquire(): boolean {
    if (this.active >= this.maxConcurrent) return false;
    this.active++;
    return true;
  }

  release(): void {
    this.active = Math.max(0, this.active - 1);
  }
}
