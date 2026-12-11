const VIDEO = "./ontab-demo.mp4";

export function DemoPage() {
  return (
    <div className="demo">
      <a className="back" href="#/">
        ← Home
      </a>
      <p className="eyebrow">Demo · 1:21</p>
      <h1>OnTab in action</h1>
      <p className="lede">
        Creator clubs, prepaid memberships, and a real renewal: 1 GNOT forwarded to the creator, 30 days added to the
        member's expiry. Recorded on the Onyx testnet before the mainnet launch; the same realms now run on mainnet.
      </p>
      <video className="demo-video card" src={VIDEO} poster="./ontab-demo-poster.jpg" controls playsInline preload="metadata">
        Your browser can't play this video. <a href={VIDEO}>Download it</a>.
      </video>
      <div className="actions">
        <a className="btn btn-primary" href="#/c/the-bard">
          Visit The Tavern Bard
        </a>
        <a className="btn" href={VIDEO} download>
          Download mp4
        </a>
      </div>
    </div>
  );
}
