import { useEffect, useState } from "react";
import { config } from "../config";
import { listClubs, type Club } from "../gno/api";
import { gnot, periodName } from "../format";

export function Home() {
  const [clubs, setClubs] = useState<Club[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listClubs()
      .then(setClubs)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">On-chain subscriptions</p>
          <h1>
            Put it on my <span className="ink">tab</span>.
          </h1>
          <p className="lede">
            OnTab lets anyone sell a subscription on-chain. Fans prepay in GNOT, the money goes straight to the creator,
            and any realm can check who's a member with one call.
          </p>
          <div className="actions">
            <a className="btn btn-primary" href="#clubs">
              Find a club
            </a>
            <a className="btn" href="#/create">
              Start your own
            </a>
            <a className="btn" href="#/demo">
              ▶ Watch the demo
            </a>
          </div>
        </div>
        <Receipt />
      </section>

      <section className="three">
        <div>
          <h3>No custody</h3>
          <p>Every payment is forwarded to the creator in the same transaction. OnTab never holds a coin.</p>
        </div>
        <div>
          <h3>Renew anytime</h3>
          <p>Paying early never wastes time: new periods are added to your current expiry.</p>
        </div>
        <div>
          <h3>Plans can't change</h3>
          <p>Price and period are fixed when a plan is created. Creators can only pause new sign-ups.</p>
        </div>
      </section>

      <section id="clubs">
        <div className="section-head">
          <h2>Clubs on Backstage</h2>
          <span className="muted">a demo app built on OnTab: members-only walls</span>
        </div>
        {error && <p className="error">Could not load clubs: {error}</p>}
        {!clubs && !error && <div className="grid">{[0, 1, 2].map((i) => <div key={i} className="card skeleton" />)}</div>}
        {clubs && clubs.length === 0 && (
          <div className="card empty">
            <p>No clubs yet.</p>
            <a className="btn btn-primary" href="#/create">
              Open the first one
            </a>
          </div>
        )}
        {clubs && clubs.length > 0 && (
          <div className="grid">
            {clubs.map((c) => (
              <a key={c.slug} className="card club-card" href={`#/c/${encodeURIComponent(c.slug)}`}>
                <h3>{c.title}</h3>
                {c.bio && <p className="muted clamp">{c.bio}</p>}
                <div className="club-meta">
                  <span className="price">
                    {gnot(c.price)} <small>/ {periodName(c.period)}</small>
                  </span>
                  <span className="muted">
                    {c.members} {c.members === 1 ? "member" : "members"} · {c.posts} posts
                  </span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      <section className="dev card">
        <h2>Gate anything in your realm</h2>
        <p className="muted">OnTab is a public realm. Any realm can check a subscription with a single call:</p>
        <pre>
          <code>{`import "${config.ontabPath}"

func Post(cur realm, body string) {
    if !ontab.IsActive(planID, cur.Previous().Address()) {
        panic("members only")
    }
    // ...
}`}</code>
        </pre>
      </section>
    </>
  );
}

function Receipt() {
  return (
    <div className="receipt" aria-hidden="true">
      <p className="receipt-head">THE TAVERN</p>
      <p className="receipt-sub">tab #0001 · {config.chainId}</p>
      <hr />
      <div className="receipt-row">
        <span>Bard Supporter × 3</span>
        <span>3.000 GNOT</span>
      </div>
      <div className="receipt-row muted">
        <span>period</span>
        <span>30 days</span>
      </div>
      <div className="receipt-row muted">
        <span>held by OnTab</span>
        <span>0.000 GNOT</span>
      </div>
      <hr />
      <div className="receipt-row total">
        <span>PAID TO CREATOR</span>
        <span>3.000 GNOT</span>
      </div>
      <p className="receipt-foot">active · 90 days left</p>
      <p className="receipt-stamp">PAID</p>
    </div>
  );
}
