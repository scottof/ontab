#!/usr/bin/env bash
# Deploys OnTab and the Backstage demo to a gno.land chain (default: Onyx testnet).
#
# Required env:
#   KEY            gnokey key name that signs everything
#   PASSWORD_FILE  file holding that key's password
# Optional env:
#   GNOKEY         gnokey binary (must match the chain's release), default "gnokey"
#   KEY_HOME       gnokey home dir, default gnokey's own
#   NAMESPACE      default nym-scottof001
#   REMOTE         default https://rpc.onyx.testnets.gno.land:443
#   CHAIN_ID       default onyx-1
#   STEPS          space separated subset of: ontab backstage (default: both)
#
# The namespace must already be registered to the signing key.
set -euo pipefail

: "${KEY:?set KEY}"
: "${PASSWORD_FILE:?set PASSWORD_FILE}"
GNOKEY=${GNOKEY:-gnokey}
NAMESPACE=${NAMESPACE:-nym-scottof001}
REMOTE=${REMOTE:-https://rpc.onyx.testnets.gno.land:443}
CHAIN_ID=${CHAIN_ID:-onyx-1}
STEPS=${STEPS:-ontab backstage}
HOME_FLAG=()
[[ -n "${KEY_HOME:-}" ]] && HOME_FLAG=(-home "$KEY_HOME")

ROOT=$(cd "$(dirname "$0")/.." && pwd)
ONTAB_PATH="gno.land/r/$NAMESPACE/ontab/v0"
BACKSTAGE_PATH="gno.land/r/$NAMESPACE/backstage/v1"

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

# On onyx a deploy is parked until the approver type-checks and enables it.
wait_live() {
  for _ in $(seq 1 60); do
    s=$(status "$1")
    echo "  $1: ${s:-unknown}"
    [[ "$s" == "live" ]] && return 0
    sleep 10
  done
  echo "package $1 did not go live in 10 minutes" >&2
  return 1
}

# The module path in gnomod.toml must match the deploy path.
check_module() {
  grep -q "module = \"$2\"" "$1/gnomod.toml" || {
    echo "$1/gnomod.toml does not declare $2" >&2
    exit 1
  }
}

for step in $STEPS; do
  case "$step" in
  ontab)
    check_module "$ROOT/gno/r/ontab" "$ONTAB_PATH"
    echo "Deploying $ONTAB_PATH"
    tx addpkg -pkgdir "$ROOT/gno/r/ontab" -pkgpath "$ONTAB_PATH" \
      -gas-fee 300000ugnot -gas-wanted 150000000 -max-deposit 30000000ugnot
    wait_live "$ONTAB_PATH"
    ;;
  backstage)
    check_module "$ROOT/gno/r/backstage" "$BACKSTAGE_PATH"
    echo "Deploying $BACKSTAGE_PATH"
    tx addpkg -pkgdir "$ROOT/gno/r/backstage" -pkgpath "$BACKSTAGE_PATH" \
      -gas-fee 300000ugnot -gas-wanted 150000000 -max-deposit 30000000ugnot
    wait_live "$BACKSTAGE_PATH"
    ;;
  *)
    echo "unknown step $step" >&2
    exit 1
    ;;
  esac
done
echo "Done."
