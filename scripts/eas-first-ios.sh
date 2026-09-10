#!/usr/bin/env bash
# One-command iOS path after Expo + Apple accounts exist.
# Does not enrol in Apple Developer, create an Expo account, or submit for you.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MOBILE="$ROOT/apps/mobile"
PROFILE="${1:-development}"

cd "$MOBILE"

if ! command -v npx >/dev/null 2>&1; then
  echo "Node/npx is required."
  exit 1
fi

echo "==> Checking Expo login (eas whoami)"
if ! npx --yes eas-cli@16 whoami >/dev/null 2>&1; then
  echo
  echo "Not logged in to Expo."
  echo "  1. Create a free account at https://expo.dev (if you do not have one)"
  echo "  2. Run:  pnpm eas:login"
  echo "  3. Re-run: pnpm eas:ios:dev"
  exit 1
fi

WHO="$(npx --yes eas-cli@16 whoami)"
echo "    logged in as $WHO"

if [[ -z "${EAS_PROJECT_ID:-}" ]]; then
  echo
  echo "==> No EAS_PROJECT_ID in the environment."
  echo "    Link this app once (interactive):  pnpm eas:init"
  echo "    Then export EAS_PROJECT_ID from the printed project id, or re-run"
  echo "    this script if eas init wrote extra.eas.projectId for you."
  echo
  echo "    Continuing to build — EAS CLI will prompt to create/link if needed."
fi

case "$PROFILE" in
  development|preview|production|simulator) ;;
  *)
    echo "Unknown profile: $PROFILE (use development|preview|production|simulator)"
    exit 1
    ;;
esac

echo "==> eas build --platform ios --profile $PROFILE"
echo "    On first run, sign in to Apple when EAS asks (uses your Developer Program)."
exec npx --yes eas-cli@16 build --platform ios --profile "$PROFILE"
