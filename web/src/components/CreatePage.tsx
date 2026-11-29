import { useState, type FormEvent } from "react";
import { createClub, createPlan, plansOf } from "../gno/api";
import { gnot, parseGnot } from "../format";
import { useWallet } from "../wallet-context";

const PERIODS = [
  { label: "1 hour (try it out)", seconds: 3600 },
  { label: "1 week", seconds: 7 * 86400 },
  { label: "30 days", seconds: 30 * 86400 },
  { label: "1 year", seconds: 365 * 86400 },
];

type Step = "idle" | "plan" | "club" | "done";

export function CreatePage() {
  const { account, connect, connecting, installed } = useWallet();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [bio, setBio] = useState("");
  const [planName, setPlanName] = useState("Supporter");
  const [price, setPrice] = useState("1");
  const [period, setPeriod] = useState(30 * 86400);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  const priceUgnot = parseGnot(price);
  const slugOk = /^[a-z0-9-]{3,32}$/.test(slug);
  const valid = title.trim() && slugOk && planName.trim() && priceUgnot !== null;

  const onTitle = (v: string) => {
    // Suggest a slug from the title until the user edits it.
    if (!slug || slug === toSlug(title)) setSlug(toSlug(v));
    setTitle(v);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!account || !valid || priceUgnot === null) return;
    setError(null);
    try {
      setStep("plan");
      await createPlan(account.address, planName.trim(), priceUgnot, period);
      // The new plan is the merchant's highest id.
      const mine = await plansOf(account.address);
      const planId = Math.max(...mine.map((p) => p.id));
      setStep("club");
      await createClub(account.address, slug, title.trim(), bio.trim(), planId);
      setStep("done");
      window.location.hash = `#/c/${slug}`;
    } catch (err) {
      setError((err as Error).message);
      setStep("idle");
    }
  };

  return (
    <div className="create">
      <a className="back" href="#/">
        ← Home
      </a>
      <h1>Start a club</h1>
      <p className="lede">
        Two transactions: an OnTab plan (what fans pay) and a Backstage club (where members post). Payments go straight
        to your wallet.
      </p>

      <form className="card form" onSubmit={(e) => void submit(e)}>
        <fieldset>
          <legend>Your club</legend>
          <label className="field">
            <span>Title</span>
            <input value={title} onChange={(e) => onTitle(e.target.value)} maxLength={64} placeholder="The Tavern Bard" required />
          </label>
          <label className="field">
            <span>Address</span>
            <div className="slug">
              <span className="muted">#/c/</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} maxLength={32} placeholder="the-bard" aria-invalid={slug !== "" && !slugOk} />
            </div>
            <small className="muted">3-32 characters: a-z, 0-9 and -</small>
          </label>
          <label className="field">
            <span>Bio</span>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="What do members get?" />
          </label>
        </fieldset>

        <fieldset>
          <legend>Membership plan</legend>
          <label className="field">
            <span>Plan name</span>
            <input value={planName} onChange={(e) => setPlanName(e.target.value)} maxLength={64} required />
          </label>
          <div className="row">
            <label className="field">
              <span>Price (GNOT)</span>
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" aria-invalid={priceUgnot === null} />
            </label>
            <label className="field">
              <span>Every</span>
              <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
                {PERIODS.map((p) => (
                  <option key={p.seconds} value={p.seconds}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {priceUgnot !== null && (
            <p className="muted small">
              Fans pay {gnot(priceUgnot)} per period. Price and period can never change once created.
            </p>
          )}
        </fieldset>

        {error && <p className="error">{error}</p>}
        {account ? (
          <button className="btn btn-primary wide" disabled={!valid || step !== "idle"}>
            {step === "plan" ? "1/2 Creating plan… confirm in Adena" : step === "club" ? "2/2 Opening club… confirm in Adena" : "Create plan & open club"}
          </button>
        ) : installed ? (
          <button type="button" className="btn btn-primary wide" onClick={() => void connect()} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Adena"}
          </button>
        ) : (
          <a className="btn btn-primary wide" href="https://adena.app" target="_blank" rel="noreferrer">
            Install Adena
          </a>
        )}
      </form>
    </div>
  );
}

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}
