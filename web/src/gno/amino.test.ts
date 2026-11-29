import { describe, expect, it } from "vitest";
import { decodeN, decodeResults } from "./amino";
import { toPlan } from "./api";

const str = (value: string) => ({ T: { "@type": "/gno.PrimitiveType", value: "16" }, V: { "@type": "/gno.StringValue", value } });
const int = (n: bigint) => {
  const b = new Uint8Array(8);
  new DataView(b.buffer).setBigInt64(0, n, true);
  return { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: btoa(String.fromCharCode(...b)) };
};
const zero = { T: { "@type": "/gno.PrimitiveType", value: "1024" } };

// Same shape vm/qeval_json returns for ontab.GetPlan(1).
const planJSON = JSON.stringify({
  results: [
    {
      T: { "@type": "/gno.RefType", ID: "gno.land/r/nym-scottof001/ontab/v0.PlanView" },
      V: {
        "@type": "/gno.StructValue",
        Fields: [
          int(1n),
          str("g1uxhv9ef2r05q7d2g94n0vgn26jfv0jjypwt7st"),
          str("Bard Supporter"),
          int(1_000_000n),
          int(2_592_000n),
          { T: { "@type": "/gno.PrimitiveType", value: "4" }, N: "AQAAAAAAAAA=" },
          int(1_764_400_000n),
          int(1n),
          zero,
        ],
      },
    },
  ],
});

describe("amino decoding", () => {
  it("decodes little-endian int64 words", () => {
    expect(decodeN("yAAAAAAAAAA=")).toBe(200n);
    expect(decodeN("//////////8=")).toBe(-1n);
  });

  it("maps a PlanView in field order, zero values included", () => {
    expect(toPlan(decodeResults(planJSON)[0])).toEqual({
      id: 1,
      merchant: "g1uxhv9ef2r05q7d2g94n0vgn26jfv0jjypwt7st",
      name: "Bard Supporter",
      price: 1_000_000n,
      period: 2_592_000,
      active: true,
      createdAt: 1_764_400_000,
      subscribers: 1,
      revenue: 0n,
    });
  });

  it("surfaces evaluation errors", () => {
    expect(() => decodeResults(JSON.stringify({ results: [], "@error": "boom" }))).toThrow("boom");
  });
});
