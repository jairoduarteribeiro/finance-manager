#!/usr/bin/env sh
set -eu

destination=${1:?usage: sh scripts/install-quality-tools.sh DESTINATION}
shellcheck_version=0.12.0
actionlint_version=1.7.12
hadolint_version=2.20.0

case $(uname -sm) in
  'Linux x86_64')
    shellcheck_arch=x86_64
    actionlint_arch=amd64
    hadolint_arch=x86_64
    shellcheck_sha=11b3672390576d2dc9d7172d52d51a90f917100b07e0f840a1a96bcc6bc9294e
    actionlint_sha=8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8
    hadolint_sha=dd80566ef40c34262073b2a01cef83e1d7c7aabafcc389723cc8e2d8a1688c3a
    ;;
  'Linux aarch64')
    shellcheck_arch=aarch64
    actionlint_arch=arm64
    hadolint_arch=arm64
    shellcheck_sha=67c620344c90f87fe229844d537bc45499c9e6bb93efeb136d0ccf05b6f51aed
    actionlint_sha=325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6
    hadolint_sha=9c0791d5c7321fcfdf12ff0371bbda9ae21af41e64abd2b9fda2a2cc43b421f6
    ;;
  *)
    echo 'The quality tools installer supports Linux on x86_64 and arm64.' >&2
    exit 1
    ;;
esac

downloads=$(mktemp -d)
trap 'rm -rf -- "$downloads"' EXIT
trap 'exit 1' HUP INT TERM

download() {
  url=$1
  output=$downloads/$2
  checksum=$3
  curl --fail --silent --show-error --location --retry 3 --output "$output" "$url"
  printf '%s  %s\n' "$checksum" "$output" | sha256sum --check
}

download "https://github.com/koalaman/shellcheck/releases/download/v$shellcheck_version/shellcheck-v$shellcheck_version.linux.$shellcheck_arch.tar.gz" shellcheck.tar.gz "$shellcheck_sha"
download "https://github.com/rhysd/actionlint/releases/download/v$actionlint_version/actionlint_${actionlint_version}_linux_$actionlint_arch.tar.gz" actionlint.tar.gz "$actionlint_sha"
download "https://github.com/hadolint/hadolint/releases/download/v$hadolint_version/hadolint-linux-$hadolint_arch" hadolint "$hadolint_sha"

tar -xOzf "$downloads/shellcheck.tar.gz" "shellcheck-v$shellcheck_version/shellcheck" > "$downloads/shellcheck"
tar -xOzf "$downloads/actionlint.tar.gz" actionlint > "$downloads/actionlint"
mkdir -p "$destination"
install -m 755 "$downloads/shellcheck" "$downloads/actionlint" "$downloads/hadolint" "$destination"
