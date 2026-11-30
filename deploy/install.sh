#!/usr/bin/env bash
# Sets up a Tickbox Cloud node on a fresh Ubuntu 22.04/24.04 server that runs nothing else.
# Copy this folder to the server (rsync -a --exclude node_modules ./ root@host:/root/tickbox-src/), then as root:
#   DOMAIN=api.example.com bash /root/tickbox-src/deploy/install.sh
# Strangers' code will run on this machine (inside locked-down containers). Do not use a server that hosts other sites.
set -euo pipefail
: "${DOMAIN:?set DOMAIN to the hostname that points at this server, e.g. DOMAIN=api.tickbox.cloud}"
REPO_DIR=/opt/tickbox
export DEBIAN_FRONTEND=noninteractive

apt-get update -y
apt-get install -y ca-certificates curl gnupg rsync debian-keyring debian-archive-keyring apt-transport-https ufw

# Docker (official repo)
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y && apt-get install -y docker-ce docker-ce-cli containerd.io
fi

# gVisor (runsc): a user-space kernel between every session and the host, registered as a Docker runtime
if ! command -v runsc >/dev/null; then
  curl -fsSL https://gvisor.dev/archive.key | gpg --dearmor -o /usr/share/keyrings/gvisor-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/gvisor-archive-keyring.gpg] https://storage.googleapis.com/gvisor/releases release main" > /etc/apt/sources.list.d/gvisor.list
  apt-get update -y && apt-get install -y runsc
fi
runsc install >/dev/null 2>&1 || true
systemctl restart docker
docker info --format '{{json .Runtimes}}' | grep -q runsc || { echo "!! gVisor runtime did not register with Docker"; exit 1; }

# Node.js 22 (NodeSource)
if ! node -v 2>/dev/null | grep -q '^v2[2-9]'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

# Caddy for HTTPS
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi

# Service user: may talk to Docker, nothing else
id tickbox >/dev/null 2>&1 || useradd --system --home /var/lib/tickbox --create-home --shell /usr/sbin/nologin tickbox
usermod -aG docker tickbox

SRC=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
mkdir -p "$REPO_DIR"
rsync -a --delete --exclude node_modules --exclude .git --exclude ui --exclude promo --exclude brand --exclude data \
  --exclude contracts/artifacts --exclude contracts/cache "$SRC/" "$REPO_DIR/"
# the anchorer only needs ethers from contracts/ (the node itself has no dependencies)
(cd "$REPO_DIR/contracts" && npm ci --omit=dev --no-audit --no-fund)
chown -R root:root "$REPO_DIR"; chmod -R a+rX "$REPO_DIR"

for img in alpine:3.20 python:3.12-slim node:24-slim; do docker pull -q "$img"; done

install -m 0644 "$REPO_DIR/deploy/tickbox.service" /etc/systemd/system/tickbox.service
sed "s/{DOMAIN}/$DOMAIN/" "$REPO_DIR/deploy/Caddyfile" > /etc/caddy/Caddyfile

ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable

install -m 0644 "$REPO_DIR/deploy/tickbox-anchor.service" /etc/systemd/system/tickbox-anchor.service
install -m 0644 "$REPO_DIR/deploy/tickbox-anchor.timer" /etc/systemd/system/tickbox-anchor.timer
install -d -m 0750 /etc/tickbox

systemctl daemon-reload
systemctl enable --now tickbox
# anchoring goes live once /etc/tickbox/anchor.env holds TICKBOX_ANCHOR and ANCHOR_KEY (see README)
if [ -f /etc/tickbox/anchor.env ]; then systemctl enable --now tickbox-anchor.timer; fi
systemctl reload caddy || systemctl restart caddy

sleep 2
curl -fsS http://127.0.0.1:8787/v1/node && echo
echo "Done. Public API: https://$DOMAIN  (logs: journalctl -u tickbox -f)"
echo "Fund an account: sudo -u tickbox TICKBOX_DATA=/var/lib/tickbox node $REPO_DIR/server/main.js credit <account> <USDG>"
