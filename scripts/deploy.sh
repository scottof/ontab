#!/usr/bin/env bash
# Deploys OnTab and the Backstage demo to a gno.land chain (default: mainnet).
#
# Required env:
#   KEY            gnokey key name that signs everything
#   PASSWORD_FILE  file holding that key's password
# Optional env:
#   GNOKEY         gnokey binary (must match the chain's release), default "gnokey"
#   KEY_HOME       gnokey home dir, default gnokey's own
#   NAMESPACE      default nym-scottof001 (must already be registered to KEY)
#   REMOTE         default https://rpc.gno.land:443
#   CHAIN_ID       default gnoland-1 (use onyx-1 with the Onyx RPC for testnet)
#   STEPS          space separated subset of: ontab backstage (default: both)
#   WAIT_MINUTES   how long to wait for each package to be enabled, default 5
#
# Mainnet and Onyx park new packages until an approver enables them. A package
# still parked when the wait ends is left in the queue and the next step runs
# anyway: Backstage, which imports OnTab, is enabled once OnTab is live.
# Test files are not deployed: they only matter locally, they would add to the
# storage deposit, and their test-only imports need not exist on chain.
set -euo pipefail

: "${KEY:?set KEY}"
: "${PASSWORD_FILE:?set PASSWORD_FILE}"
GNOKEY=${GNOKEY:-gnokey}
NAMESPACE=${NAMESPACE:-nym-scottof001}
REMOTE=${REMOTE:-https://rpc.gno.land:443}
CHAIN_ID=${CHAIN_ID:-gnoland-1}
STEPS=${STEPS:-ontab backstage}
WAIT_MINUTES=${WAIT_MINUTES:-5}
HOME_FLAG=()
[[ -n "${KEY_HOME:-}" ]] && HOME_FLAG=(-home "$KEY_HOME")

ROOT=$(cd "$(dirname "$0")/.." && pwd)
ONTAB_PATH="gno.land/r/$NAMESPACE/ontab/v0"
BACKSTAGE_PATH="gno.land/r/$NAMESPACE/backstage/v1"
STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT

tx() {
  # gnokey reads one line: add the newline a password file may lack.
  printf '%s\n' "$(cat "$PASSWORD_FILE")" |
    "$GNOKEY" maketx "$@" -broadcast -chainid "$CHAIN_ID" -remote "$REMOTE" \
      "${HOME_FLAG[@]}" -insecure-password-stdin "$KEY"
}

status() {
  "$GNOKEY" query vm/qpkgmeta_json -remote "$REMOTE" -data "$1" 2>/dev/null |
    sed -n 's/^data: //p' | sed -n 's/.*"status":"\([a-z]*\)".*/\1/p'
}

wait_live() {
  local rounds=$((WAIT_MINUTES * 6))
  for _ in $(seq 1 "$rounds"); do
    s=$(status "$1")
    [[ "$s" == "live" ]] && { echo "  $1: live"; return 0; }
    sleep 10
  done
  echo "  $1: ${s:-unknown} after ${WAIT_MINUTES}m, left in the approval queue"
}

# Copies a package without its tests, after checking its module path.
stage() {
  local src=$1 path=$2 dst="$STAGE/$(basename "$1")"
  grep -q "module = \"$path\"" "$src/gnomod.toml" || {
    echo "$src/gnomod.toml does not declare $path" >&2
    exit 1
  }
  mkdir -p "$dst"
  cp "$src/gnomod.toml" "$dst/"
  for f in "$src"/*.gno; do
    [[ "$f" == *_test.gno ]] || cp "$f" "$dst/"
  done
  echo "$dst"
}

deploy() {
  local dir=$1 path=$2 deposit=$3
  echo "Deploying $path to $CHAIN_ID"
  tx addpkg -pkgdir "$(stage "$dir" "$path")" -pkgpath "$path" \
    -gas-fee 300000ugnot -gas-wanted 150000000 -max-deposit "$deposit"
  wait_live "$path"
}

for step in $STEPS; do
  case "$step" in
  ontab) deploy "$ROOT/gno/r/ontab" "$ONTAB_PATH" 15000000ugnot ;;
  backstage) deploy "$ROOT/gno/r/backstage" "$BACKSTAGE_PATH" 15000000ugnot ;;
  *)
    echo "unknown step $step" >&2
    exit 1
    ;;
  esac
done
echo "Done."
