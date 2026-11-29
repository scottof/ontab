import { config } from "../config";
import { cleanError } from "./rpc";

// Minimal typing of the Adena wallet API injected as window.adena.
// See https://docs.adena.app/integrations

interface AdenaResponse<T = unknown> {
  code: number;
  status: "success" | "failure" | string;
  type: string;
  message: string;
  data: T;
}

interface AdenaAccount {
  address: string;
  coins: string;
  chainId: string;
}

interface AdenaMessage {
  type: "/vm.m_call";
  value: { caller: string; send: string; pkg_path: string; func: string; args: string[] };
}

interface Adena {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<AdenaAccount>>;
  AddNetwork(n: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  DoContract(tx: {
    messages: AdenaMessage[];
    gasFee?: number;
    gasWanted?: number;
    memo?: string;
  }): Promise<AdenaResponse<{ hash: string; height: string }>>;
  On(event: "changedAccount" | "changedNetwork", cb: (v: string) => void): void;
}

declare global {
  interface Window {
    adena?: Adena;
  }
}

export const hasAdena = () => typeof window !== "undefined" && !!window.adena;

function adena(): Adena {
  if (!window.adena) throw new Error("Adena wallet not found. Install it from adena.app.");
  return window.adena;
}

export interface Account {
  address: string;
  ugnot: bigint;
  chainId: string;
}

function parseUgnot(coins: string): bigint {
  const m = coins.match(/(\d+)ugnot/);
  return m ? BigInt(m[1]) : 0n;
}

/** Connects Adena, makes sure it is on the configured network, returns the account. */
export async function connect(): Promise<Account> {
  const w = adena();
  const est = await w.AddEstablish("OnTab");
  // 4001 = already connected.
  if (est.status !== "success" && est.code !== 4001) throw new Error(est.message);
  await ensureNetwork();
  return getAccount();
}

export async function getAccount(): Promise<Account> {
  const res = await adena().GetAccount();
  if (res.status !== "success") throw new Error(res.message);
  return { address: res.data.address, ugnot: parseUgnot(res.data.coins ?? ""), chainId: res.data.chainId };
}

async function ensureNetwork() {
  const w = adena();
  const acc = await w.GetAccount();
  if (acc.status === "success" && acc.data.chainId === config.chainId) return;
  let sw = await w.SwitchNetwork(config.chainId);
  if (sw.status !== "success") {
    const add = await w.AddNetwork({ chainId: config.chainId, chainName: config.chainName, rpcUrl: config.rpcUrl });
    if (add.status !== "success" && !/already/i.test(add.message)) throw new Error(add.message);
    sw = await w.SwitchNetwork(config.chainId);
    if (sw.status !== "success") throw new Error(sw.message);
  }
}

export function onAccountChange(cb: () => void) {
  if (!window.adena) return;
  window.adena.On("changedAccount", cb);
  window.adena.On("changedNetwork", cb);
}

export interface Call {
  pkgPath: string;
  func: string;
  args: string[];
  /** ugnot attached to the call, for payable functions. */
  sendUgnot?: bigint;
  gasWanted?: number;
}

/** Calls a realm function through Adena and waits for inclusion. */
export async function callRealm(caller: string, { pkgPath, func, args, sendUgnot, gasWanted = 30_000_000 }: Call) {
  const send = sendUgnot && sendUgnot > 0n ? `${sendUgnot}ugnot` : "";
  const res = await adena().DoContract({
    messages: [{ type: "/vm.m_call", value: { caller, send, pkg_path: pkgPath, func, args } }],
    gasWanted,
    // Onyx price floor is 1ugnot per 1000 gas. The whole fee is charged
    // whatever gas is used, so keep the margin small.
    gasFee: Math.ceil((gasWanted * 1.5) / 1000),
  });
  if (res.status !== "success") {
    const detail = typeof res.data === "object" && res.data ? JSON.stringify(res.data) : "";
    throw new Error(cleanError(`${res.message} ${detail}`));
  }
  return res.data;
}
