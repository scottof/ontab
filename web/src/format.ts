const UGNOT = 1_000_000n;

/** 2500000n -> "2.5 GNOT". */
export function gnot(ugnot: bigint): string {
  const whole = (ugnot / UGNOT).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (ugnot % UGNOT).toString().padStart(6, "0").replace(/0+$/, "");
  return `${whole}${frac ? "." + frac : ""} GNOT`;
}

/** "2.5" -> 2500000n. Returns null for anything that isn't a positive amount with at most 6 decimals. */
export function parseGnot(s: string): bigint | null {
  const m = s.trim().match(/^(\d+)(?:\.(\d{1,6}))?$/);
  if (!m) return null;
  const v = BigInt(m[1]) * UGNOT + BigInt((m[2] ?? "").padEnd(6, "0"));
  return v > 0n ? v : null;
}

/** A period in seconds as words: 2592000 -> "30 days", 3600 -> "hour". */
export function periodName(seconds: number): string {
  const units: [number, string][] = [
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [secs, name] of units) {
    if (seconds % secs === 0) {
      const n = seconds / secs;
      return n === 1 ? name : `${n} ${name}s`;
    }
  }
  return `${seconds} seconds`;
}

/** Time left until `target` (unix s) from `now` (unix s): "12d 4h", "3h 20m", "45s". */
export function timeLeft(target: number, now: number): string {
  let s = Math.max(0, target - now);
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  s -= h * 3600;
  const m = Math.floor(s / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s - m * 60}s`;
  return `${s}s`;
}

export function shortAddr(a: string): string {
  return a.length > 14 ? `${a.slice(0, 7)}…${a.slice(-5)}` : a;
}

export function date(unix: number): string {
  return new Date(unix * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
