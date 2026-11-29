import { useEffect, useState } from "react";
import { config, webUrl } from "./config";
import { gnot, shortAddr } from "./format";
import { ClubPage } from "./components/ClubPage";
import { CreatePage } from "./components/CreatePage";
import { DemoPage } from "./components/DemoPage";
import { Home } from "./components/Home";
import { MyTabs } from "./components/MyTabs";
import { useWallet } from "./wallet-context";

type Route = { page: "home" } | { page: "me" } | { page: "create" } | { page: "demo" } | { page: "club"; slug: string };

function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (h === "/me") return { page: "me" };
  if (h === "/create") return { page: "create" };
  if (h === "/demo") return { page: "demo" };
  const m = h.match(/^\/c\/([^/]+)$/);
  if (m) return { page: "club", slug: decodeURIComponent(m[1]) };
  return { page: "home" };
}

export function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseRoute(window.location.hash));
      if (window.location.hash.startsWith("#/")) window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  return (
    <div className="app">
      <Header />
      <main>
        {route.page === "home" && <Home />}
        {route.page === "me" && <MyTabs />}
        {route.page === "create" && <CreatePage />}
        {route.page === "demo" && <DemoPage />}
        {route.page === "club" && <ClubPage key={route.slug} slug={route.slug} />}
      </main>
      <footer className="footer">
        <span>
          OnTab · <code>{config.chainId}</code> testnet
        </span>
        <a href={webUrl(config.ontabPath)} target="_blank" rel="noreferrer">
          OnTab realm ↗
        </a>
        <a href={webUrl(config.backstagePath)} target="_blank" rel="noreferrer">
          Backstage realm ↗
        </a>
        <a href="https://github.com/scottof/ontab" target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
      </footer>
    </div>
  );
}

function Header() {
  const { account, connect, connecting, installed, error } = useWallet();
  return (
    <header className="header">
      <a href="#/" className="brand" aria-label="OnTab home">
        <span className="brand-mark" aria-hidden="true">
          ≡
        </span>
        OnTab
      </a>
      <nav className="nav">
        <a href="#/demo">Demo</a>
        <a href="#/me">My tabs</a>
        <a href="#/create">For creators</a>
        <span className="net" title={config.rpcUrl}>
          {config.chainId}
        </span>
        {account ? (
          <span className="acct" title={account.address}>
            <code>{shortAddr(account.address)}</code>
            <small>{gnot(account.ugnot)}</small>
          </span>
        ) : installed ? (
          <button className="btn btn-small" onClick={() => void connect()} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Adena"}
          </button>
        ) : (
          <a className="btn btn-small" href="https://adena.app" target="_blank" rel="noreferrer">
            Get Adena
          </a>
        )}
      </nav>
      {error && <p className="error header-error">{error}</p>}
    </header>
  );
}
