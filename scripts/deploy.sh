#!/usr/bin/env bash
#
# Production deploy. Invoked only by .github/workflows/deploy.yml, which runs
# after the CI workflow concludes successfully for a push to the default
# branch, so a failed pipeline never reaches this script.
#
# The steps live here rather than in a repository variable so that the deploy
# is reviewed like any other change in git.
#
# Configuration comes from the `production` GitHub environment:
#   DATABASE_URL           production PostgreSQL, used by `prisma migrate deploy`
#   DEPLOY_HOST            hostname of the Node host
#   DEPLOY_USER            ssh user that owns the deployment directory
#   DEPLOY_PATH            absolute directory served by the process manager
#   DEPLOY_SERVICE         systemd unit to restart (default: medorch)
#   DEPLOY_SSH_KEY         ssh private key for DEPLOY_USER, if any
#   DEMO_SEED_PASSWORD     when set, refreshes the synthetic demo dates on deploy
#   SEED_EXPECTED_HOST     optional host guard for the demo refresh
#
# While DEPLOY_HOST / DEPLOY_USER / DEPLOY_PATH are unset the script reports
# that nothing was deployed and exits successfully, keeping a green CI run from
# turning into a red deploy job on a repository with no target yet.

set -euo pipefail

log() { printf '%s\n' "$*"; }
notice() { printf '::notice::%s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

if [ -z "${DEPLOY_HOST:-}" ] || [ -z "${DEPLOY_USER:-}" ] || [ -z "${DEPLOY_PATH:-}" ]; then
  notice "No deploy target configured (DEPLOY_HOST/DEPLOY_USER/DEPLOY_PATH); nothing was deployed."
  exit 0
fi

: "${DATABASE_URL:?DATABASE_URL must be set for prisma migrate deploy}"

TARGET="${DEPLOY_USER}@${DEPLOY_HOST}"
SERVICE="${DEPLOY_SERVICE:-medorch}"
SSH_OPTS=(-o BatchMode=yes -o StrictHostKeyChecking=accept-new)
if [ -n "${DEPLOY_SSH_KEY:-}" ]; then
  KEY_FILE="$(mktemp)"
  trap 'rm -f "$KEY_FILE"' EXIT
  printf '%s\n' "$DEPLOY_SSH_KEY" > "$KEY_FILE"
  chmod 600 "$KEY_FILE"
  SSH_OPTS+=(-i "$KEY_FILE")
fi

if [ -n "${GITHUB_WORKSPACE:-}" ]; then
  cd "$GITHUB_WORKSPACE"
else
  cd "$(dirname "$0")/.."
fi

# Migrations run once, from here, before any instance serves the new build.
log "Applying pending migrations"
npx prisma migrate deploy

# This script only runs after CI passed, so the demo refresh lands on green pushes.
if [ -n "${DEMO_SEED_PASSWORD:-}" ]; then
  log "Refreshing synthetic demo data for the current date"
  SEED_CONFIRM_PRODUCTION=true npx tsx prisma/seed.production.ts --refresh
else
  notice "DEMO_SEED_PASSWORD is not set; skipping demo data refresh."
fi

log "Building the application"
npm run build

log "Copying the build to ${TARGET}:${DEPLOY_PATH}"
rsync -az --delete -e "ssh ${SSH_OPTS[*]}" \
  .next public prisma package.json package-lock.json \
  "${TARGET}:${DEPLOY_PATH}/"

# The host already ran `npm ci` once; only the client and the build change.
ssh "${SSH_OPTS[@]}" "$TARGET" \
  "cd '$DEPLOY_PATH' && npm ci --omit=dev && npx prisma generate && sudo -n systemctl restart '$SERVICE'"

log "Deployed ${GITHUB_SHA:-the current checkout} to ${TARGET}:${DEPLOY_PATH}"
