import { useCallback, useEffect, useState } from "react";
import { config, webUrl } from "../config";
import { chainNow, expiresAt, getClub, getPosts, post, subscribe, type Club, type Post } from "../gno/api";
import { gnot, periodName, shortAddr, timeLeft } from "../format";
import { useWallet } from "../wallet-context";

const PERIOD_CHOICES = [1, 3, 6, 12];

export function ClubPage({ slug }: { slug: string }) {
  const { account, connect, connecting, installed, refresh } = useWallet();
  const [club, setClub] = useState<Club | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [expiry, setExpiry] = useState(0);
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  const [periods, setPeriods] = useState(1);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"subscribe" | "post" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, p, t] = await Promise.all([getClub(slug), getPosts(slug), chainNow()]);
      setClub(c);
      setPosts(p);
      setNow(t);
      setExpiry(account ? await expiresAt(c.planId, account.address) : 0);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [slug, account]);

  useEffect(() => {
    void load();
  }, [load]);

  // Tick the local clock between chain reads so countdowns move.
  useEffect(() => {
    const t = setInterval(() => setNow((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  if (!club) {
    return error ? (
      <div className="card empty">
        <h2>Club not found</h2>
        <p className="muted">{error}</p>
        <a className="btn" href="#/">
          Back
        </a>
      </div>
    ) : (
      <div className="card skeleton tall" />
    );
  }

  const isCreator = account?.address === club.creator;
  const active = expiry > now;
  const canPost = isCreator || active;
  const total = club.price * BigInt(periods);

  const doSubscribe = async () => {
    if (!account) return;
    setBusy("subscribe");
    setError(null);
    setNotice(null);
    try {
      await subscribe(account.address, { id: club.planId, price: club.price }, periods);
      setNotice(`Paid ${gnot(total)} to the creator. Welcome to the club!`);
      await load();
      void refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const doPost = async () => {
    if (!account || !draft.trim()) return;
    setBusy("post");
    setError(null);
    try {
      await post(account.address, club.slug, draft.trim());
      setDraft("");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="club">
      <a className="back" href="#/">
        ← All clubs
      </a>
      <header className="club-head">
        <h1>{club.title}</h1>
        {club.bio && <p className="lede">{club.bio}</p>}
        <p className="muted small">
          by <code>{shortAddr(club.creator)}</code> · {club.members} active {club.members === 1 ? "member" : "members"} ·{" "}
          <a href={`${webUrl(config.backstagePath)}:${club.slug}`} target="_blank" rel="noreferrer">
            on-chain page ↗
          </a>
        </p>
      </header>

      <div className="club-layout">
        <section className="card wall">
          <h2>Wall</h2>
          {canPost ? (
            <div className="composer">
              <textarea
                value={draft}
                maxLength={280}
                rows={3}
                placeholder={isCreator ? "Post an update for your members…" : "Say hi to the club…"}
                onChange={(e) => setDraft(e.target.value)}
              />
              <div className="composer-row">
                <span className="muted small">{draft.length}/280</span>
                <button className="btn btn-primary" onClick={() => void doPost()} disabled={!draft.trim() || busy !== null}>
                  {busy === "post" ? "Confirm in Adena…" : "Post"}
                </button>
              </div>
            </div>
          ) : (
            <p className="locked">🔒 Posting is for members. Subscribe to join the conversation.</p>
          )}
          {posts.length === 0 ? (
            <p className="muted">Nothing here yet.</p>
          ) : (
            <ul className="posts">
              {posts.map((p, i) => (
                <li key={`${p.at}-${i}`} className={p.byCreator ? "by-creator" : ""}>
                  <p>{p.body}</p>
                  <span className="muted small">
                    {p.byCreator ? "creator" : shortAddr(p.author)} · {timeLeft(now, p.at)} ago
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="card plan">
          <p className="eyebrow">Membership</p>
          <h3>{club.planName}</h3>
          <p className="plan-price">
            {gnot(club.price)} <small>per {periodName(club.period)}</small>
          </p>

          {account && active && (
            <p className="status ok">
              Active · {timeLeft(expiry, now)} left
            </p>
          )}
          {account && !active && expiry > 0 && <p className="status">Expired. Renew to post again.</p>}

          {isCreator ? (
            <p className="muted">This is your club. Members' payments go straight to your wallet.</p>
          ) : !club.planOpen ? (
            <p className="muted">The creator has paused new subscriptions.</p>
          ) : (
            <>
              <div className="periods" role="radiogroup" aria-label="Number of periods">
                {PERIOD_CHOICES.map((n) => (
                  <button key={n} role="radio" aria-checked={periods === n} className={periods === n ? "on" : ""} onClick={() => setPeriods(n)}>
                    {n}×
                  </button>
                ))}
              </div>
              <p className="muted small">
                {periods} × {periodName(club.period)} = <strong>{gnot(total)}</strong>
                {active ? ", added to your current expiry" : ""}
              </p>
              {account ? (
                <button className="btn btn-primary wide" onClick={() => void doSubscribe()} disabled={busy !== null}>
                  {busy === "subscribe" ? "Confirm in Adena…" : active ? `Extend for ${gnot(total)}` : `Subscribe for ${gnot(total)}`}
                </button>
              ) : installed ? (
                <button className="btn btn-primary wide" onClick={() => void connect()} disabled={connecting}>
                  {connecting ? "Connecting…" : "Connect Adena to subscribe"}
                </button>
              ) : (
                <a className="btn btn-primary wide" href="https://adena.app" target="_blank" rel="noreferrer">
                  Install Adena to subscribe
                </a>
              )}
            </>
          )}
          {notice && <p className="status ok">{notice}</p>}
          {error && <p className="error">{error}</p>}
          {account && account.ugnot < total && !isCreator && (
            <p className="muted small">
              Not enough GNOT in this wallet for {gnot(total)} plus gas.
              {config.faucetUrl && (
                <>
                  {" "}
                  <a href={config.faucetUrl} target="_blank" rel="noreferrer">
                    Get testnet GNOT from the faucet
                  </a>
                  .
                </>
              )}
            </p>
          )}
          <p className="muted small">
            Plan #{club.planId} on{" "}
            <a href={`${webUrl(config.ontabPath)}:plan/${club.planId}`} target="_blank" rel="noreferrer">
              OnTab ↗
            </a>
          </p>
        </aside>
      </div>
    </div>
  );
}
