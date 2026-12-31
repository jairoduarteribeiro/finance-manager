#!/usr/bin/env sh
# Commit checks. Dependencies are installed for the devcontainer, so a commit
# made outside of it is checked inside the running devcontainer.
set -eu

run_checks() {
  bun --bun lint-staged --hide-all

  # Check the whole staged tree, including deletions, without local edits.
  snapshot=$(mktemp -d)
  trap 'rm -rf -- "$snapshot"' EXIT
  trap 'exit 1' HUP INT TERM
  git checkout-index --all --prefix="$snapshot/"
  ln -s "$PWD/node_modules" "$snapshot/node_modules"
  cd "$snapshot"
  bun run lint:files
  bun run db:generate
  bun run typecheck
  bun run test:unit
}

fail() {
  echo "pre-commit: $1" >&2
  exit 1
}

if [ -f /.dockerenv ] || [ -f /run/.containerenv ]; then
  run_checks
  exit 0
fi

root=$(git rev-parse --show-toplevel)
command -v docker >/dev/null || fail "Docker not found. Commit from the devcontainer."

container=$(docker ps --quiet --filter "label=devcontainer.local_folder=$root" | head -n 1)
[ -n "$container" ] || fail "start the devcontainer to commit: the checks run inside it."

# Docker Desktop can prefix the bind source with /host_mnt.
workspace=$(docker inspect --format \
  '{{- $root := index .Config.Labels "devcontainer.local_folder" -}}
   {{- range .Mounts -}}
     {{- if eq .Source $root (print "/host_mnt" $root) -}}
       {{- .Destination -}}
     {{- end -}}
   {{- end -}}' \
  "$container")
[ -n "$workspace" ] || fail "this folder is not mounted in the devcontainer."

user=$(docker exec "$container" stat -c %U "$workspace")

# Git may pass a temporary index to the hook. Use the same index in the container.
index=$(git rev-parse --path-format=absolute --git-path index)
case $index in
  "$root"/*) index=$workspace${index#"$root"} ;;
  *) fail "Git index is outside the mounted workspace: $index" ;;
esac

exec docker exec --user "$user" --workdir "$workspace" \
  --env "GIT_INDEX_FILE=$index" \
  "$container" sh scripts/pre-commit.sh
