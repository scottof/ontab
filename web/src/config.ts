const env = import.meta.env;

// Defaults target gno.land mainnet. Point the VITE_* variables at another
// chain (see .env.example) to run the app against Onyx or a local gnodev.
export const config = {
  chainId: env.VITE_CHAIN_ID ?? "gnoland-1",
  chainName: env.VITE_CHAIN_NAME ?? "Gno.land Mainnet",
  rpcUrl: env.VITE_RPC_URL ?? "https://rpc.gno.land:443",
  gnowebUrl: env.VITE_GNOWEB_URL ?? "https://gno.land",
  ontabPath: env.VITE_ONTAB_PATH ?? "gno.land/r/nym-scottof001/ontab/v0",
  backstagePath: env.VITE_BACKSTAGE_PATH ?? "gno.land/r/nym-scottof001/backstage/v1",
  // Mainnet has no faucet; testnets set one.
  faucetUrl: env.VITE_FAUCET_URL ?? "",
} as const;

export const webUrl = (pkgPath: string) => `${config.gnowebUrl}${pkgPath.replace(/^gno\.land/, "")}`;
