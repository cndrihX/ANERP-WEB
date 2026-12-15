#!/usr/bin/env bash
set -Eeuo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run this setup script with sudo on the Rocky Linux Oracle host." >&2
  exit 1
fi
if [[ ! -f /etc/rocky-release ]]; then
  echo "This setup is intended for Rocky Linux." >&2
  exit 1
fi
if [[ "$(hostname -s)" != "anerp-linux" ]]; then
  echo "Unexpected host; refusing to install browser tooling on a different host." >&2
  exit 1
fi

dnf install -y \
  git curl ca-certificates \
  alsa-lib atk at-spi2-atk cairo cups-libs dbus-libs expat \
  fontconfig glib2 gtk3 libX11 libXcomposite libXdamage libXext \
  libXfixes libXrandr libXcursor libXi libXinerama libXrender libXtst \
  libXScrnSaver libxshmfence libdrm libgbm libxcb libxkbcommon \
  mesa-libEGL nspr nss pango

node_major="$(node -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)"
if [[ "$node_major" -lt 20 ]]; then
  if ! dnf module enable -y nodejs:22; then
    dnf module enable -y nodejs:20
  fi
  dnf install -y nodejs npm
  node_major="$(node -p 'Number(process.versions.node.split(".")[0])')"
fi
if [[ "$node_major" -lt 20 ]]; then
  echo "Node.js 20 or newer is required by the pinned Playwright version." >&2
  exit 1
fi

workdir="$(pwd -P)"
[[ -f "$workdir/package.json" && -f "$workdir/playwright.commercial.config.ts" && -d "$workdir/tests/e2e" ]]
id rocky >/dev/null
install -d -o rocky -g rocky -m 0750 /home/rocky/.cache/ms-playwright
runuser -u rocky -- env HOME=/home/rocky PLAYWRIGHT_BROWSERS_PATH=/home/rocky/.cache/ms-playwright bash -lc '
  set -Eeuo pipefail
  cd "$1"
  npm install --no-audit --no-fund
  npx playwright install chromium
  node -e '\''const p=require("@playwright/test/package.json"); if(p.version!=="1.66.0") process.exit(1); console.log("Playwright Test",p.version,"installed");'\''
  npx playwright --version
' _ "$workdir"

echo "ROCKY_PLAYWRIGHT_SETUP=READY"
