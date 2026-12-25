#!/usr/bin/env bash
# Builds the Raft demo on /work/kv-store: public/raft/raft.wasm, the loader Go
# needs beside it, and lib/raft-build.ts, which records what was built.
#
# The Raft code comes from the kvstore repository at the commit below. To move
# the demo to a newer version, change KVSTORE_COMMIT and run this again.
# Needs git and Go 1.27 or newer.
set -euo pipefail
cd "$(dirname "$0")/.."

KVSTORE_REPO=https://github.com/jaydenmistry/kvstore.git
KVSTORE_COMMIT=595d3a1

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

git clone --quiet "$KVSTORE_REPO" "$work/kvstore"
git -C "$work/kvstore" checkout --quiet "$KVSTORE_COMMIT"
mkdir "$work/kvstore/cmd/raftdemo"
cp demos/raft/*.go "$work/kvstore/cmd/raftdemo/"

(
  cd "$work/kvstore"
  go vet ./cmd/raftdemo
  go test ./cmd/raftdemo
  GOOS=js GOARCH=wasm go build -trimpath -ldflags='-s -w' -o "$work/raft.wasm" ./cmd/raftdemo
)

mkdir -p public/raft
cp "$work/raft.wasm" public/raft/raft.wasm
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" public/raft/wasm_exec.js

# The version goes in the URL, so browsers can cache both files for good.
version=$(cat public/raft/raft.wasm public/raft/wasm_exec.js | sha256sum | cut -c1-12)
cat > lib/raft-build.ts <<TS
/** Written by scripts/build-raft-demo.sh. Don't edit. */
export const raftBuild = {
  version: '$version',
  commit: '$(git -C "$work/kvstore" rev-parse HEAD)',
} as const;
TS

echo "raft.wasm: $(wc -c < public/raft/raft.wasm) bytes, $(gzip -9c public/raft/raft.wasm | wc -c) gzipped, version $version"
