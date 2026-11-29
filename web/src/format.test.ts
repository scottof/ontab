import { describe, expect, it } from "vitest";
import { gnot, parseGnot, periodName, timeLeft } from "./format";

describe("format", () => {
  it("formats GNOT", () => {
    expect(gnot(2_500_000n)).toBe("2.5 GNOT");
    expect(gnot(1n)).toBe("0.000001 GNOT");
    expect(gnot(1_234_000_000n)).toBe("1,234 GNOT");
  });

  it("parses GNOT input", () => {
    expect(parseGnot("2.5")).toBe(2_500_000n);
    expect(parseGnot("0.000001")).toBe(1n);
    expect(parseGnot("1")).toBe(1_000_000n);
    expect(parseGnot("0")).toBeNull();
    expect(parseGnot("1.0000001")).toBeNull();
    expect(parseGnot("-1")).toBeNull();
    expect(parseGnot("abc")).toBeNull();
  });

  it("names periods", () => {
    expect(periodName(2_592_000)).toBe("30 days");
    expect(periodName(86_400)).toBe("day");
    expect(periodName(3600)).toBe("hour");
    expect(periodName(5400)).toBe("90 minutes");
  });

  it("formats time left", () => {
    expect(timeLeft(100, 100)).toBe("0s");
    expect(timeLeft(100 + 45, 100)).toBe("45s");
    expect(timeLeft(100 + 3600 + 1200, 100)).toBe("1h 20m");
    expect(timeLeft(100 + 12 * 86400 + 4 * 3600, 100)).toBe("12d 4h");
    expect(timeLeft(50, 100)).toBe("0s");
  });
});
