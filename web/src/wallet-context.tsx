import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { connect as connectAdena, getAccount, hasAdena, onAccountChange, type Account } from "./gno/wallet";
import { config } from "./config";

interface WalletState {
  account: Account | null;
  connecting: boolean;
  error: string | null;
  installed: boolean;
  connect: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<WalletState | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [installed, setInstalled] = useState(hasAdena());

  // Adena injects itself after page load; check again shortly after mount.
  useEffect(() => {
    if (installed) return;
    const t = setTimeout(() => setInstalled(hasAdena()), 800);
    return () => clearTimeout(t);
  }, [installed]);

  const refresh = useCallback(async () => {
    if (!hasAdena()) return;
    try {
      const acc = await getAccount();
      setAccount(acc.chainId === config.chainId ? acc : null);
    } catch {
      setAccount(null);
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      setAccount(await connectAdena());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConnecting(false);
    }
  }, []);

  useEffect(() => {
    if (!installed) return;
    onAccountChange(() => void refresh());
  }, [installed, refresh]);

  return (
    <Ctx.Provider value={{ account, connecting, error, installed, connect, refresh }}>{children}</Ctx.Provider>
  );
}

export function useWallet(): WalletState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWallet outside WalletProvider");
  return v;
}
