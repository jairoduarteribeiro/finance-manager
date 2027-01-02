#!/usr/bin/env sh
# Execute a command inside this project's devcontainer.
# - Inside the container: runs directly.
# - On the host with a running devcontainer: runs via docker exec.
# - On the host with no running devcontainer: starts it via @devcontainers/cli.
set -eu

devcontainer_cli_version=0.93.0
export DOCKER_CLI_HINTS=false

fail() {
  printf 'devcontainer-exec: %s\n' "$1" >&2
  exit 1
}

if [ "$#" -eq 0 ]; then
  fail 'usage: sh scripts/devcontainer-exec.sh <command> [args...]'
fi

if [ -f /.dockerenv ] || [ -f /run/.containerenv ]; then
  exec "$@"
fi

command -v git >/dev/null 2>&1 || fail 'git not found on host.'
command -v docker >/dev/null 2>&1 || fail 'Docker not found on host. Do not fall back to host project tools.'
docker info >/dev/null 2>&1 || fail 'Docker daemon is not running. Start Docker and retry.'

root=$(git rev-parse --show-toplevel)
root_phys=$(cd "$root" && pwd -P)
current_dir=$(pwd -P)

find_container() {
  docker ps --quiet --filter "label=devcontainer.local_folder=$root" | head -n 1
}

run_devcontainer_cli() {
  if command -v devcontainer >/dev/null 2>&1; then
    devcontainer "$@"
    return
  fi

  command -v npx >/dev/null 2>&1 || fail 'Neither devcontainer CLI nor npx was found on host.'
  npx --yes "@devcontainers/cli@$devcontainer_cli_version" "$@"
}

resolve_user() {
  metadata=$(docker inspect --format '{{index .Config.Labels "devcontainer.metadata"}}' "$1" 2>/dev/null || true)
  for key in remoteUser containerUser; do
    value=$(printf '%s\n' "$metadata" \
      | sed -n "s/.*\"$key\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" \
      | tail -n 1)
    if [ -n "$value" ]; then
      printf '%s\n' "$value"
      return 0
    fi
  done

  config_user=$(docker inspect --format '{{.Config.User}}' "$1" 2>/dev/null || true)
  if [ -n "$config_user" ]; then
    printf '%s\n' "$config_user"
    return 0
  fi

  docker exec "$1" stat -c %U "$2"
}

exec_in_container() {
  container=$1
  shift

  # Docker Desktop can prefix the bind source with /host_mnt.
  workspace=$(docker inspect --format \
    '{{- $root := index .Config.Labels "devcontainer.local_folder" -}}
     {{- range .Mounts -}}
       {{- if eq .Source $root (print "/host_mnt" $root) -}}
         {{- .Destination -}}
       {{- end -}}
     {{- end -}}' \
    "$container")
  [ -n "$workspace" ] || fail 'this folder is not mounted in the devcontainer.'

  workdir=$workspace
  case $current_dir in
    "$root_phys") ;;
    "$root_phys"/*) workdir=$workspace${current_dir#"$root_phys"} ;;
  esac

  user=$(resolve_user "$container" "$workspace")
  [ -n "$user" ] || fail 'could not determine container user.'

  if [ -t 0 ] && [ -t 1 ]; then
    exec docker exec --interactive --tty --user "$user" --workdir "$workdir" "$container" "$@"
  fi

  exec docker exec --interactive --user "$user" --workdir "$workdir" "$container" "$@"
}

container=$(find_container)
if [ -n "$container" ]; then
  exec_in_container "$container" "$@"
fi

[ -f "$root/.devcontainer/.env" ] || fail 'missing .devcontainer/.env. Copy .devcontainer/.env.example to .devcontainer/.env first.'

run_devcontainer_cli up --workspace-folder "$root" >&2

container=$(find_container)
if [ -n "$container" ]; then
  exec_in_container "$container" "$@"
fi

if command -v devcontainer >/dev/null 2>&1; then
  exec devcontainer exec --workspace-folder "$root" "$@"
fi

command -v npx >/dev/null 2>&1 || fail 'Neither devcontainer CLI nor npx was found on host.'
exec npx --yes "@devcontainers/cli@$devcontainer_cli_version" exec --workspace-folder "$root" "$@"
