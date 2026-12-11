#!/bin/sh
# Installs one checksum-verified Bun release into $BUN_INSTALL (issue #139).
#
# Usage: install-bun <version>
#
# Replaces `curl https://bun.sh/install | bash`, which executed an unversioned script and ran
# whatever archive it downloaded. The archive is chosen the way that script chooses it —
# architecture, libc, and the AVX2 baseline fallback on x64 — but its SHA256 is pinned below
# from the release's SHASUMS256.txt, so a corrupted or substituted download fails the build.
# Bumping Bun means bumping the version and all six digests together; the unit test in
# tests/unit/tooling/image-hardening.test.ts holds this table to package.json's packageManager.
set -eu

version="${1:?usage: install-bun <version>}"
prefix="${BUN_INSTALL:-/root/.bun}"
machine="$(uname -m)"

case "$machine" in
  x86_64) arch=x64 ;;
  aarch64 | arm64) arch=aarch64 ;;
  *) echo "install-bun: unsupported architecture ${machine}" >&2; exit 1 ;;
esac

libc=""
if [ -e "/lib/ld-musl-${machine}.so.1" ]; then
  libc="-musl"
fi

variant=""
if [ "$arch" = "x64" ] && ! grep -q avx2 /proc/cpuinfo 2>/dev/null; then
  variant="-baseline"
fi

asset="bun-linux-${arch}${libc}${variant}.zip"

case "${version}/${asset}" in
  1.4.5/bun-linux-x64.zip) sha256=94559b3b528995a49452f9f2404cec74f2efd7d06e0a000a8cd214b02c3666eb ;;
  1.4.5/bun-linux-x64-baseline.zip) sha256=dcb23a18a1c2fff12d57bcef696dbbb42eb67fde29f43816ecb595459a24c463 ;;
  1.4.5/bun-linux-aarch64.zip) sha256=18656a3bf0ea5641f5796ae4213b75255579a70a0fded2f337933785568cdf84 ;;
  1.4.5/bun-linux-x64-musl.zip) sha256=9b6bdba1fa0914b6adfe48e4438212e2c106d9199b77ba642a9b8a3968a49a59 ;;
  1.4.5/bun-linux-x64-musl-baseline.zip) sha256=96fb94108eed872ff623ed39007d6b5699a83a5d0086fcfba84921c18145e3e6 ;;
  1.4.5/bun-linux-aarch64-musl.zip) sha256=d655765d3a0c0fdf707e27c7aa1a4f2c84f1bbc1f759db7e6e3d3c5be414396c ;;
  *) echo "install-bun: no pinned checksum for ${asset} at bun-v${version}" >&2; exit 1 ;;
esac

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT

curl --retry 5 --retry-delay 2 -fsSL \
  -o "${workdir}/${asset}" \
  "https://github.com/oven-sh/bun/releases/download/bun-v${version}/${asset}"
printf '%s  %s\n' "$sha256" "${workdir}/${asset}" | sha256sum -c -

unzip -q "${workdir}/${asset}" -d "${workdir}/extract"
install -d "${prefix}/bin"
install -m 0755 "${workdir}/extract/${asset%.zip}/bun" "${prefix}/bin/bun"
ln -sf bun "${prefix}/bin/bunx"

"$prefix/bin/bun" --version
