#!/usr/bin/env bash
# Deploy the client-rendered build (dist/) to the S3 bucket + CloudFront distribution created by
# https://github.com/knapsack-org/infrastructure (stack knapview).
# Needs AWS credentials and two variables (terraform output of that stack):
#   KNAPVIEW_BUCKET, KNAPVIEW_DISTRIBUTION_ID
# Run `npm run build` first. Used as is by .github/workflows/deploy.yml.
set -euo pipefail

: "${KNAPVIEW_BUCKET:?set KNAPVIEW_BUCKET (terraform output bucket)}"
: "${KNAPVIEW_DISTRIBUTION_ID:?set KNAPVIEW_DISTRIBUTION_ID (terraform output distribution_id)}"

cd "$(dirname "$0")/.."
if [ ! -f dist/index.html ] || [ ! -f dist/404.html ]; then
  echo "dist/index.html or dist/404.html not found: run 'npm run build' first" >&2
  exit 1
fi

# 1. Content-hashed assets first, cached for a year.
# shortcut: old hashed assets (assets/ and the Next.js-era _next/) are never deleted, so open tabs keep working;
# prune the bucket if it grows.
aws s3 sync dist/assets "s3://$KNAPVIEW_BUCKET/assets" \
  --cache-control "public,max-age=31536000,immutable"

# 2. index.html, 404.html and the rest, revalidated on every request; other files no longer in dist/ are removed.
aws s3 sync dist "s3://$KNAPVIEW_BUCKET" --exclude "assets/*" --exclude "_next/*" --delete \
  --cache-control "public,max-age=0,must-revalidate"

# 3. Drop CloudFront's cached copies.
aws cloudfront create-invalidation --distribution-id "$KNAPVIEW_DISTRIBUTION_ID" --paths "/*" \
  --query Invalidation.Id --output text
