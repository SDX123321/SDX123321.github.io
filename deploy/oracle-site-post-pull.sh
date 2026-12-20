#!/usr/bin/env bash
set -euo pipefail

case "${0##*/}:${1:-}" in
  post-merge:0 | post-rewrite:rebase) ;;
  *) exit 0 ;;
esac

if [[ "$(git symbolic-ref --quiet --short HEAD)" != main ]]; then
  exit 0
fi

checkout=$(git rev-parse --show-toplevel)
if ! "$checkout/../bin/deploy"; then
  printf 'Site deploy failed. See %s/../logs for details.\n' "$checkout" >&2
  exit 1
fi
