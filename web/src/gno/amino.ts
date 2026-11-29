// Decoder for the Amino JSON TypedValues returned by the vm/qeval_json query.
//
// Only the shapes the OnTab and Backstage getters return are supported: strings, integers,
// bools, structs of those, and slices of structs. Integers come as base64
// little-endian 8-byte words in the "N" field and are decoded to bigint,
// because token amounts exceed Number.MAX_SAFE_INTEGER. A field that holds its
// zero value carries neither "N" nor "V" and decodes to null.

export type Raw = string | bigint | null | Raw[];

interface TypedValue {
  T?: { "@type"?: string; value?: string };
  V?: {
    "@type"?: string;
    value?: string;
    Fields?: TypedValue[];
    Base?: { List?: TypedValue[] };
    Offset?: string | number;
    Length?: string | number;
  };
  N?: string;
}

export function decodeN(n: string): bigint {
  const bytes = Uint8Array.from(atob(n), (c) => c.charCodeAt(0));
  let v = 0n;
  for (let i = bytes.length - 1; i >= 0; i--) {
    v = (v << 8n) | BigInt(bytes[i]);
  }
  // Two's complement for negative int64 values.
  if (bytes.length === 8 && bytes[7] & 0x80) {
    v -= 1n << 64n;
  }
  return v;
}

export function decodeValue(tv: TypedValue): Raw {
  if (tv.N !== undefined) return decodeN(tv.N);
  const v = tv.V;
  if (!v) return null;
  switch (v["@type"]) {
    case "/gno.StringValue":
      return v.value ?? "";
    case "/gno.StructValue":
      return (v.Fields ?? []).map(decodeValue);
    case "/gno.SliceValue": {
      const list = v.Base?.List ?? [];
      const offset = Number(v.Offset ?? 0);
      const length = v.Length === undefined ? list.length - offset : Number(v.Length);
      return list.slice(offset, offset + length).map(decodeValue);
    }
    default:
      throw new Error(`unsupported value type ${v["@type"]}`);
  }
}

export function decodeResults(json: string): Raw[] {
  const parsed = JSON.parse(json) as { results?: TypedValue[]; "@error"?: string };
  if (parsed["@error"]) throw new Error(parsed["@error"]);
  return (parsed.results ?? []).map(decodeValue);
}

// Field readers that turn null (zero value) into the right default.
export const str = (r: Raw): string => (typeof r === "string" ? r : "");
export const big = (r: Raw): bigint => (typeof r === "bigint" ? r : 0n);
export const num = (r: Raw): number => Number(big(r));
export const bool = (r: Raw): boolean => big(r) !== 0n;
export const list = (r: Raw): Raw[] => (Array.isArray(r) ? r : []);
