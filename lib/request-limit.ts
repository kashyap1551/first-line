// A limit on how many requests one running copy of the server takes (Step 120, finding 44).
// Counted in memory, for everyone together: no address or anything else about a visitor is kept.

export function requestLimit(max: number, windowMs: number) {
  let taken: number[] = [];
  return function take(now: number = Date.now()): boolean {
    taken = taken.filter((time) => now - time < windowMs);
    if (taken.length >= max) return false;
    taken.push(now);
    return true;
  };
}
