import { useEffect, useState } from "react";
import { chainNow, subscribe, subscriptionsOf, type Subscription } from "../gno/api";
import { date, gnot, periodName, timeLeft } from "../format";
import { useWallet } from "../wallet-context";

export function MyTabs() {
  const { account, connect, connecting, installed, refresh } = useWallet();
  const [subs, setSubs] = useState<Subscription[] | null>(null);
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async (addr: string) => {
    const [s, t] = await Promise.all([subscriptionsOf(addr), chainNow()]);
    setSubs(s.sort((a, b) => b.expiresAt - a.expiresAt));
    setNow(t);
  };

  useEffect(() => {
    if (account) load(account.address).catch((e: Error) => setError(e.message));
  }, [account]);

  useEffect(() => {
    const t = setInterval(() => setNow((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (!account) {
    return (
      <div className="card empty">
        <h2>Your tabs</h2>
        <p className="muted">Connect your wallet to see your subscriptions.</p>
        {installed ? (
          <button className="btn btn-primary" onClick={() => void connect()} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Adena"}
          </button>
        ) : (
          <a className="btn btn-primary" href="https://adena.app" target="_blank" rel="noreferrer">
            Install Adena
          </a>
        )}
      </div>
    );
  }

  const renew = async (s: Subscription) => {
    setBusy(s.planId);
    setError(null);
    try {
      await subscribe(account.address, { id: s.planId, price: s.price }, 1);
      await load(account.address);
      void refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="tabs-page">
      <h1>Your tabs</h1>
      {error && <p className="error">{error}</p>}
      {!subs && <div className="card skeleton" />}
      {subs && subs.length === 0 && (
        <div className="card empty">
          <p className="muted">No subscriptions yet.</p>
          <a className="btn btn-primary" href="#/">
            Find a club
          </a>
        </div>
      )}
      <div className="tab-list">
        {subs?.map((s) => {
          const active = s.expiresAt > now;
          return (
            <div key={s.planId} className={`card tab ${active ? "is-active" : "is-expired"}`}>
              <div>
                <h3>{s.planName}</h3>
                <p className="muted small">
                  {gnot(s.price)} per {periodName(s.period)} · since {date(s.startedAt)} · paid {gnot(s.paid)} in total
                </p>
              </div>
              <div className="tab-right">
                <span className={`status ${active ? "ok" : ""}`}>
                  {active ? `${timeLeft(s.expiresAt, now)} left` : `expired ${date(s.expiresAt)}`}
                </span>
                <button className="btn" onClick={() => void renew(s)} disabled={busy !== null}>
                  {busy === s.planId ? "Confirm in Adena…" : `+1 ${periodName(s.period)} · ${gnot(s.price)}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
