#!/usr/bin/env bash
# Zips the promo kit (showcase page, media, screenshots, social images and website-kit docs)
# into promo/touchline-takes-promo-kit.zip. Run from anywhere: bash promo/website-kit/build-zip.sh
set -euo pipefail

PROMO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$PROMO_DIR/touchline-takes-promo-kit.zip"
NAME="touchline-takes-promo-kit"

cd "$PROMO_DIR"
for f in index.html og-image.jpg card-square.jpg media shots fonts website-kit; do
  [ -e "$f" ] || { echo "missing: $PROMO_DIR/$f" >&2; exit 1; }
done

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
mkdir "$STAGE/$NAME"
cp -R index.html og-image.jpg card-square.jpg media shots fonts website-kit "$STAGE/$NAME/"
rm -f "$STAGE/$NAME/website-kit/"*.zip

rm -f "$OUT"
if command -v zip >/dev/null 2>&1; then
  (cd "$STAGE" && zip -qr -X "$OUT" "$NAME")
else
  (cd "$STAGE" && python3 -m zipfile -c "$OUT" "$NAME")
fi
echo "wrote $OUT ($(du -h "$OUT" | cut -f1))"
