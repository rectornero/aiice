#!/usr/bin/env bash
# Builds and publishes TZERØ TCG to Cloudflare (run by .github/workflows/cloudflare.yml), then checks it from outside.
#   main  → Worker tzero-tcg at https://tcg.tzero.live, then posts the release to Artache
#   other → Worker tzero-tcg-preview at its workers.dev address
set -euo pipefail
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] || [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then echo "Cloudflare secrets not set yet: nothing published."; exit 0; fi
W="npx --yes wrangler@4"
B="${CF_BRANCH:-main}"

npm run build
if [ "$B" = main ]; then
  $W deploy --env="" | tee /tmp/deploy.log
  SITE="https://tcg.tzero.live"
else
  $W deploy --env preview | tee /tmp/deploy.log
  SITE=$(grep -oE 'https://tzero-tcg-preview\.[a-z0-9-]+\.workers\.dev' /tmp/deploy.log | head -1)
fi
echo "Published $B at $SITE"
echo "### Published \`$B\` at $SITE" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"

# Check it from outside: the app loads, the API answers, and a whole bot match runs through the live relay.
sleep 10
node cloudflare/check.mjs "$SITE"

if [ "$B" = main ] && [ -n "${ARTACHE_TOKEN:-}" ]; then
  TITLE="Deployed: $(printf '%s' "${COMMIT_MSG:-new version}" | head -1)"
  node scripts/artache.mjs post "$TITLE" --kind release --url "$SITE" --author "Cloudflare deploy" \
    --body "A new production build of TZERØ TCG is live at $SITE. ${COMMIT_URL:-}" || echo "Artache post failed (the release itself is fine)."
fi
