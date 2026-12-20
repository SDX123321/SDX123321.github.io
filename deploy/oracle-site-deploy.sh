#!/usr/bin/env bash
set -Eeuo pipefail

state=$(cd -- "$(dirname -- "$0")/.." && pwd -P)
source_repo="$state/source"
legacy_repo="$HOME/SDX123321.github.io"
site_url=https://stu.zzzzcx.com
mkdir -p -- "$state"/{builds,logs,releases}
exec 9>"$state/deploy.lock"
flock 9

while IFS= read -r variable; do
  unset "$variable"
done < <(git rev-parse --local-env-vars)

revision=$(git -C "$source_repo" rev-parse --verify refs/heads/main)
release_id="$(date -u +%Y%m%dT%H%M%S%N)-${revision:0:12}"
exec > >(tee -a "$state/logs/$release_id.log") 2>&1
trap 'printf "Deploy failed at line %s (exit %s).\n" "$LINENO" "$?" >&2' ERR
printf 'Building main at %s (%s)\n' "$revision" "$release_id"

staging=$(mktemp -d -- "$state/builds/build.XXXXXXXX")
trap 'rm -rf -- "$staging"' EXIT
checkout="$staging/source"
release="$state/releases/$release_id"

git clone --quiet --shared --no-checkout "$source_repo" "$checkout"
git -C "$checkout" checkout --quiet --detach "$revision"
if [[ -s "$state/workspace.patch" ]]; then
  git -C "$checkout" apply --3way "$state/workspace.patch"
fi
community_script="$checkout/deploy/oracle-site-community.py"
if [[ ! -f "$community_script" ]]; then
  community_script="$state/bin/community.py"
fi
python3 "$community_script" "$legacy_repo" "$checkout"

(
  cd -- "$checkout"
  export CI=true HUSKY=0
  export PATH="$state/toolchain/node/bin:$PATH"
  node --version
  npm ci --legacy-peer-deps --no-audit --no-fund
  npm run lint
  npm run typecheck
  npm test
  npm run build
)

dist="$checkout/dist"
test -s "$dist/index.html"
test -s "$dist/sw.js"
entry=$(sed -nE 's/.*<script[^>]*src="(\/assets\/[^"]+)".*/\1/p' "$dist/index.html")
test -n "$entry"
test -s "$dist$entry"
find "$dist" -type f -name '*.map' -delete
if [[ ! -e "$dist/files" ]]; then
  ln -s -- "$legacy_repo/files" "$dist/files"
fi
test -d "$dist/files"
printf '%s\n' "$release_id" > "$dist/deployment-revision.txt"
mv -- "$dist" "$release"

if [[ "$(git -C "$source_repo" rev-parse refs/heads/main)" != "$revision" ]]; then
  printf 'Main advanced during the build. Skipping publication of %s.\n' "$release_id"
  exit 0
fi

previous=$(readlink -- "$state/current" || true)
ln -s -- "$release" "$staging/current"
mv -Tf -- "$staging/current" "$state/current"

if [[ -f "$state/nginx-live" ]]; then
  if ! observed=$(curl --fail --silent --show-error --max-time 15 \
      --connect-to stu.zzzzcx.com:443:127.0.0.1:6082 \
      "$site_url/deployment-revision.txt") || [[ "$observed" != "$release_id" ]]; then
    ln -s -- "${previous:-$legacy_repo/dist}" "$staging/rollback"
    mv -Tf -- "$staging/rollback" "$state/current"
    printf 'Publication check failed. Restored the previous release.\n' >&2
    exit 1
  fi
fi

printf 'Published %s\n' "$release_id"
