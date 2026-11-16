#!/usr/bin/env bash
# Deploy the static export (out/) to the S3 bucket + CloudFront distribution created by
# https://github.com/knapsack-org/infrastructure (stack knapview).
# Needs AWS credentials and two variables (terraform output of that stack):
#   KNAPVIEW_BUCKET, KNAPVIEW_DISTRIBUTION_ID
# Run `npm run build` first. Used as is by .github/workflows/deploy.yml.
set -euo pipefail

: "${KNAPVIEW_BUCKET:?set KNAPVIEW_BUCKET (terraform output bucket)}"
: "${KNAPVIEW_DISTRIBUTION_ID:?set KNAPVIEW_DISTRIBUTION_ID (terraform output distribution_id)}"

cd "$(dirname "$0")/.."
if [ ! -f out/index.html ]; then
  echo "out/index.html not found: run 'npm run build' first" >&2
  exit 1
fi

# 1. Content-hashed assets first, cached for a year.
# shortcut: old hashed assets are never deleted (open tabs keep working); prune the bucket if it grows.
aws s3 sync out/_next/static "s3://$KNAPVIEW_BUCKET/_next/static" \
  --cache-control "public,max-age=31536000,immutable"

# 2. Pages and the rest, revalidated on every request; files no longer in out/ are removed.
aws s3 sync out "s3://$KNAPVIEW_BUCKET" --exclude "_next/static/*" --delete \
  --cache-control "public,max-age=0,must-revalidate"

# 3. Drop CloudFront's cached copies.
aws cloudfront create-invalidation --distribution-id "$KNAPVIEW_DISTRIBUTION_ID" --paths "/*" \
  --query Invalidation.Id --output text
