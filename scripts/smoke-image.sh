#!/usr/bin/env bash
set -euo pipefail

image=${1:?Provide the production image tag}
SECONDS=0
container=$(docker run --detach --publish 127.0.0.1::3000 "$image")
cleanup() {
  if (( $? != 0 )); then
    docker logs "$container" >&2 || true
  fi
  docker stop "$container" >/dev/null 2>&1 || true
  docker rm "$container" >/dev/null 2>&1 || true
}
trap cleanup EXIT

address=$(docker port "$container" 3000/tcp)
url="http://$address"
if ! page=$(curl --fail --silent --retry 30 --retry-all-errors \
  --retry-delay 1 --retry-max-time 30 --max-time 3 "$url/"); then
  echo 'The home page did not return a successful HTTP response' >&2
  exit 1
fi
printf 'First successful HTTP response after %s seconds (1s probe interval)\n' "$SECONDS"

stylesheet='(/_next/static/[^"[:space:]]+\.css)'
if [[ ! $page =~ $stylesheet ]]; then
  echo 'The home page did not reference a built stylesheet' >&2
  exit 1
fi
curl --fail --silent --show-error --max-time 3 --output /dev/null \
  "$url${BASH_REMATCH[1]}"
curl --fail --silent --show-error --max-time 3 --output /dev/null "$url/healthz"
printf 'Verified the login page, stylesheet and container health endpoint\n'

docker image inspect --format 'Image size: {{.Size}} bytes ({{.Os}}/{{.Architecture}})' "$image"
