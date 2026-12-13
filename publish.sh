#!/usr/bin/env bash
# Publish HMadae/ad-math-utils once the (empty) repository exists on GitHub.
# Usage: bash work/ad-math-utils/publish.sh
set -euo pipefail

REPO="HMadae/ad-math-utils"
cd "$(dirname "$0")"

if ! gh repo view "$REPO" --json name >/dev/null 2>&1; then
  echo "BLOCKED: $REPO does not exist yet. Create it empty at https://github.com/new first."
  exit 2
fi

git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
git push -u origin main

echo "-- repository metadata --"
if gh repo edit "$REPO" \
  --description "Zero-dependency ad math for e-commerce: break-even ROAS, target CPA, A/B test sample size, cost-cap budget checks. Same numbers in JS/TS and Python." \
  --homepage "https://hmadae.github.io/tools/" \
  --add-topic ecommerce \
  --add-topic performance-marketing \
  --add-topic roas-calculator \
  --add-topic meta-ads \
  --add-topic ad-tech \
  --add-topic marketing-analytics \
  --add-topic ab-testing 2>/dev/null; then
  echo "description + topics set"
else
  echo "WARNING: metadata/topics write was refused (GitHub App lacks Administration:write)."
  echo "         Set them in the UI: https://github.com/$REPO  ->  About (gear)  ->  Description + Topics"
fi

echo "-- release --"
if gh release view v0.1.0 -R "$REPO" >/dev/null 2>&1; then
  echo "release v0.1.0 already exists"
else
  gh release create v0.1.0 -R "$REPO" --title "v0.1.0" --notes "First public release.

- Python \`ad_math_utils\` (3.9+, standard library only) and JavaScript/TypeScript \`ad-math-utils\` (ESM + CJS, types included)
- break-even ROAS, target CPA, A/B test sample size, cost-cap budget sufficiency, plus incremental ROAS / LTV:CAC / payback helpers
- 43 pytest + 22 node --test assertions, both suites green
- MIT"
fi

echo "-- live check --"
for u in "https://github.com/$REPO" "https://raw.githubusercontent.com/$REPO/main/README.md" "https://api.github.com/repos/$REPO"; do
  printf '%-70s ' "$u"
  curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$u"
done

echo "-- topics now --"
gh api "repos/$REPO/topics" --jq '.names' 2>/dev/null || echo "(unreadable)"
