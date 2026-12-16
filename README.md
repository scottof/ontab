# OnTab

**Subscriptions on gno.land.** OnTab is an on-chain subscription protocol: merchants publish plans, subscribers prepay in GNOT, and any realm can check whether an address is a member with a single call. **Backstage**, a creator-membership demo, shows it in action: only active subscribers can post on a creator's wall.

| | Mainnet (`gnoland-1`) | Testnet (Onyx, `onyx-1`) |
|---|---|---|
| Protocol realm | [`gno.land/r/nym-scottof001/ontab/v0`](https://gno.land/r/nym-scottof001/ontab/v0) | [same path on Onyx](https://onyx.testnets.gno.land/r/nym-scottof001/ontab/v0) |
| Demo realm | [`gno.land/r/nym-scottof001/backstage/v1`](https://gno.land/r/nym-scottof001/backstage/v1) | [same path on Onyx](https://onyx.testnets.gno.land/r/nym-scottof001/backstage/v1) |
| RPC | `https://rpc.gno.land:443` | `https://rpc.onyx.testnets.gno.land:443` |

| | |
|---|---|
| Web app (mainnet) | https://scottof.github.io/ontab/ |
| Demo club (mainnet) | [The Tavern Bard](https://gno.land/r/nym-scottof001/backstage/v1:the-bard), plan [#1](https://gno.land/r/nym-scottof001/ontab/v0:plan/1): 0.1 GNOT / 30 days |
| Demo club (Onyx) | [The Tavern Bard](https://onyx.testnets.gno.land/r/nym-scottof001/backstage/v1:the-bard), plan [#1](https://onyx.testnets.gno.land/r/nym-scottof001/ontab/v0:plan/1): 1 GNOT / 30 days |
| Wallet | [Adena](https://adena.app) |

> Built for the Gnome Tavern hackathon. OnTab is an independent project, not affiliated with or endorsed by Gno.land.

## Why

Memberships, paid newsletters, API access, premium features: most online services run on subscriptions, but on-chain apps keep rebuilding payment and expiry logic from scratch, usually holding user funds along the way. OnTab makes "is this address a paying member?" a public primitive any realm can call, while the money goes straight from subscriber to merchant.

## How it works

- **Plans.** A merchant calls `CreatePlan(name, priceUgnot, periodSeconds)`. The price and period are fixed forever, so subscribers always get what they paid for. The merchant can pause new sign-ups (`SetPlanActive`); existing subscriptions keep running.
- **Prepaid periods.** A subscriber calls `Subscribe(planID, periods)` with exactly `price × periods` ugnot attached (1 to 36 periods per payment). OnTab forwards the coins to the merchant in the same transaction and never holds funds.
- **Renew anytime.** Paying while still active adds the new periods to the current expiry, so renewing early never wastes paid time. After a subscription lapses, a new payment starts from now.
- **Check membership.** `IsActive(planID, address)` and `ExpiresAt(planID, address)` are plain reads that any realm or client can call. Unknown plans simply report `false`.

### Why prepaid, not auto-charge

A Gno realm can't pull GNOT from a wallet or run on a schedule. Instead of pretending otherwise with custodial deposits, OnTab uses prepaid periods: you pay for the time you want, and you can extend whenever you like. No allowances, no keepers, no funds parked in a contract.

### Safety

- `Subscribe` only accepts direct wallet calls (`MsgCall` from an EOA), the canonical guard that makes `OriginSend` trustworthy, and requires the exact amount in `ugnot`.
- Merchants can't subscribe to their own plans, and only the merchant can pause or resume a plan.
- Amounts are bounded so `price × periods` can't overflow.
- `Render` output sanitizes every user-supplied string (plan names, club titles, posts).

## Use it from your realm

```go
import "gno.land/r/nym-scottof001/ontab/v0"

func Post(cur realm, body string) {
    if !ontab.IsActive(planID, cur.Previous().Address()) {
        panic("members only")
    }
    // ...
}
```

That's the whole integration. Backstage (`gno/r/backstage`) is a complete example.

## Backstage demo

Creators open a club tied to one of their OnTab plans (only the plan's merchant can do that). Club walls are public to read, but only the creator and active members can post. When a membership lapses, posting locks again. Everything lives on-chain and renders in gnoweb, where the club page includes a post form.

## Using it

### Web app

[scottof.github.io/ontab](https://scottof.github.io/ontab/): browse clubs, connect Adena (the app switches it to mainnet, `gnoland-1`), subscribe for 1, 3, 6 or 12 periods, post on the wall, and see all your subscriptions with countdowns under **My tabs**. **For creators** sets up a plan and a club in two transactions.

### gnoweb

- [OnTab home](https://gno.land/r/nym-scottof001/ontab/v0): all plans, plus a form to create one.
- `…/ontab/v0:plan/<id>`: price, subscribers, a `gnokey` command to subscribe, and the integration snippet. The deployed realm prints Onyx network flags in that command; on mainnet use `-chainid gnoland-1 -remote https://rpc.gno.land:443` as below.
- `…/ontab/v0:user/<address>`: every subscription of an address.
- [Backstage](https://gno.land/r/nym-scottof001/backstage/v1) and `…/backstage/v1:<club>`: clubs, walls and a members-only post form.

### gnokey

```bash
# Subscribe to plan 1 for one period (0.1 GNOT)
gnokey maketx call -pkgpath gno.land/r/nym-scottof001/ontab/v0 -func Subscribe \
  -args 1 -args 1 -send 100000ugnot \
  -gas-fee 100000ugnot -gas-wanted 30000000 -broadcast -chainid gnoland-1 \
  -remote https://rpc.gno.land:443 YOURKEY

# Check membership
gnokey query vm/qeval -remote https://rpc.gno.land:443 \
  -data 'gno.land/r/nym-scottof001/ontab/v0.IsActive(1, "g1...")'
```

## API

**`r/nym-scottof001/ontab/v0`**

| Function | Kind | Description |
|---|---|---|
| `CreatePlan(name, priceUgnot, periodSeconds) uint64` | tx | Publish a plan paid to the caller. Period: 60 s to 366 days. |
| `SetPlanActive(planID, active)` | tx | Merchant only: pause or resume new subscriptions. |
| `Subscribe(planID, periods)` | tx, payable | Pay `price × periods` ugnot; extends an active subscription. |
| `IsActive(planID, addr) bool`, `ExpiresAt(planID, addr) int64` | read | Membership checks. |
| `GetPlan`, `ListPlans`, `PlansOf`, `PlanCount` | read | Plans. |
| `SubscriptionsOf(addr)`, `Subscribers(planID, offset, limit)`, `ActiveCount(planID)` | read | Subscriptions. |
| `Now() int64` | read | Chain time, for clients' countdowns. |

**`r/nym-scottof001/backstage/v1`**

| Function | Kind | Description |
|---|---|---|
| `CreateClub(slug, title, bio, planID)` | tx | Plan owner only. |
| `UpdateClub(slug, title, bio)` | tx | Creator only. |
| `Post(slug, body)` | tx | Creator or active member only. |
| `CanPost(slug, addr) bool` | read | |
| `ListClubs`, `GetClub`, `Posts`, `ClubCount` | read | |

Read functions return plain structs for `vm/qeval_json`. The web app reads the chain this way directly, with no SDK and no backend.

## Mainnet deployment (`gnoland-1`, `v1.8.1`)

Both realms are **live** on mainnet. The deployed code matches commit `cb86136`; later commits only touch comments and docs.

| Step | Height | Tx hash |
|---|---|---|
| Submit `r/…/ontab/v0` | 2212485 | `thp85KXYhLX8BG68Iw6Cro+Kug6o8zFB5iiL1kjcIWs=` |
| Submit `r/…/backstage/v1` | 2212540 | `7fwldRv7NIwZ5ldHCVbdxLWeavHvip58RCGeXyXroWc=` |
| `CreatePlan("Bard Supporter", 0.1 GNOT, 30 days)` → plan 1 | 2332765 | `sWD9H0pxYcyWVpw8ExseCpzZwgzadNz0KeQkajmz2a0=` |
| `CreateClub("the-bard", …, plan 1)` | | `c8YSiNCCyx4qvtbdUe3J0grKz1fIQ6ai8FohRKogcRU=` |
| Creator welcome `Post` | | `RPGN7DVhopCLMQkf7+h5GlnLZEZdt6GfM5K7MezPpow=` |
| Member `Subscribe(1, 1)` with 0.1 GNOT (paid straight to the creator) | | `VtvGIpbNBAGSPY+dZIYynMJ70gqMkTfp9qXLuRAyJX8=` |
| Member `Post` on the wall | | `nUM+upk8nKjctjwJs+6RtYl/JNxEIm0jPH+VYMZdbQk=` |

Mainnet parks new packages until an approver enables them; Backstage is enabled after OnTab, which it imports. Test files are not deployed.

## Testnet deployment proof (Onyx, `v1.8.0-rc.1`)

| Step | Tx hash |
|---|---|
| Deploy `r/…/ontab/v0` | `q+KlVvAp8RsX5cljad2z/gpcBjYEQbqn+HatGTdZLe0=` |
| Deploy `r/…/backstage/v1` | `sYlgUi4M0voqu5YENmZb7oW30gDAE2Rm38upFo9Gjns=` |
| `CreatePlan` "Bard Supporter" (1 GNOT / 30 days) | `RECZ/sCC40RSN1iSqBhKoIH47pC741qgr++lA5PM6aU=` |
| `CreateClub` the-bard | `NiGDwkCHjFBw6Wh4iS+nJpwfT4cIbVrj3V/AxEEJBMw=` |
| `Subscribe` (1 GNOT forwarded to the creator) | `2Dl4o5kPE1v/jhVDlK+7g8SYViReQtAOCx9eixe+W8w=` |
| Member `Post` | `iA8YznsQ24Pl5X32sWIe5YipHOBTFiggcRTmd8MnYgA=` |

## Repository layout

```
gno/r/ontab/       subscription protocol realm (+ tests)
gno/r/backstage/   creator-membership demo realm built on OnTab (+ tests)
web/               Vite + React app: Adena wallet, clubs, My tabs, creator setup (+ tests)
scripts/deploy.sh  deploys both realms (mainnet by default, tests excluded)
```

## Development

You need Go, Node 20+, and `gno`/`gnokey`/`gnodev` built from the release the target chain runs (mainnet: `v1.8.1`, Onyx: `v1.8.0-rc.1`):

```bash
git clone --depth 1 --branch v1.8.1 https://github.com/gnolang/gno.git
cd gno && go install ./gnovm/cmd/gno ./gno.land/cmd/gnokey && (cd contribs/gnodev && go install .)
```

From the repo root (set `GNOROOT` to that checkout):

```bash
gno test ./gno/...
gno lint ./gno/...
gno fmt -diff ./gno/...
gnodev local -chain-id dev ./gno/r/ontab ./gno/r/backstage   # local node :26657, gnoweb :8888
```

Web: `cd web && npm install && npm run typecheck && npm test && npm run dev` (point `VITE_RPC_URL` and `VITE_CHAIN_ID` at gnodev in `.env.development.local`; see `.env.example`).

## License

MIT, see [LICENSE](LICENSE).
