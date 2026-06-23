// Deterministic helpers for synthetic-but-stable history. Charts must not flicker
// across renders, so historical series use these instead of Math.random (the live
// tick still uses Math.random for realtime jitter).

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Stable 32-bit hash from arbitrary string/number parts (FNV-1a style).
export function hashSeed(...parts: (string | number)[]): number {
  let h = 2166136261
  const str = parts.join('|')
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Gaussian bump used to shape commute peaks — generalizes the formula previously
// inlined in operatorData.buildHeatmap.
export function gaussPeak(x: number, mu: number, sigma: number, amp = 1): number {
  return amp * Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma))
}

// Day index since epoch — a stable seed component so "today" is consistent within a day.
export function dayIndex(now = new Date()): number {
  return Math.floor(now.getTime() / 86_400_000)
}
