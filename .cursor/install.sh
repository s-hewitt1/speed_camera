#!/usr/bin/env bash
# Idempotent bootstrap for the Speed Camera NZ monorepo.
# Runs after the repo is checked out. Safe to run repeatedly.
set -euo pipefail

cd "$(dirname "$0")/.."

# 1. Ensure uv (Python package manager) is available.
if ! command -v uv >/dev/null 2>&1; then
  echo "==> installing uv"
  curl -LsSf https://astral.sh/uv/install.sh | sh
fi
export PATH="$HOME/.local/bin:$PATH"

# 2. JS/TS workspace (pnpm). Build the shared core so web/mobile can import it.
echo "==> pnpm install"
corepack enable
pnpm install --frozen-lockfile
echo "==> build @speed-camera-nz/core"
pnpm --filter @speed-camera-nz/core build

# 3. Python data pipeline.
echo "==> uv sync (backend/pipeline)"
(cd backend/pipeline && uv sync)

echo "==> install complete"
