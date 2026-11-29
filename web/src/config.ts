const env = import.meta.env;

export const config = {
  chainId: env.VITE_CHAIN_ID ?? "onyx-1",
  chainName: env.VITE_CHAIN_NAME ?? "Gno.land Onyx Testnet",
  rpcUrl: env.VITE_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443",
  gnowebUrl: env.VITE_GNOWEB_URL ?? "https://onyx.testnets.gno.land",
  ontabPath: env.VITE_ONTAB_PATH ?? "gno.land/r/nym-scottof001/ontab/v0",
  backstagePath: env.VITE_BACKSTAGE_PATH ?? "gno.land/r/nym-scottof001/backstage/v1",
  faucetUrl: "https://faucet.gno.land",
} as const;

export const webUrl = (pkgPath: string) => `${config.gnowebUrl}${pkgPath.replace(/^gno\.land/, "")}`;
