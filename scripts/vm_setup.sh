#!/usr/bin/env bash
set -euo pipefail

# Basic VM setup for Live Sports Calculator
# Ubuntu/Debian assumed

sudo apt update
sudo apt install -y curl git build-essential python3 python3-venv jq

# Node via nvm
if ! command -v nvm >/dev/null 2>&1; then
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
fi
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1090
. "$NVM_DIR/nvm.sh"

nvm install 18
nvm use 18
npm i -g pm2

# Optional: Docker
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo bash || true
  sudo usermod -aG docker "$USER" || true
fi

echo "VM setup complete. Re-login may be required for docker group."
