#!/usr/bin/env bash
# Copy the marketing site sources from ../frontend so the static Vercel
# deploy stays visually identical to the live homepage.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$(cd "$ROOT/../frontend" && pwd)"

mkdir -p \
  "$ROOT/app/privacy" \
  "$ROOT/app/terms" \
  "$ROOT/app/contact" \
  "$ROOT/components/phonwa" \
  "$ROOT/lib" \
  "$ROOT/public" \
  "$ROOT/styles"

cp "$SRC/app/globals.css" "$ROOT/app/globals.css"
cp "$SRC/app/page.tsx" "$ROOT/app/page.tsx"
cp "$SRC/app/privacy/page.tsx" "$ROOT/app/privacy/page.tsx"
cp "$SRC/app/terms/page.tsx" "$ROOT/app/terms/page.tsx"
cp "$SRC/app/contact/page.tsx" "$ROOT/app/contact/page.tsx"
cp "$SRC/lib/utils.ts" "$ROOT/lib/utils.ts"
cp "$SRC/lib/app-url.ts" "$ROOT/lib/app-url.ts"

for f in PhonwaHome EvervaultCard PhonwaScrollMotion PhonwaSmoothScroll WaterOrb ContactForm; do
  cp "$SRC/components/phonwa/${f}.tsx" "$ROOT/components/phonwa/${f}.tsx"
done

cp "$SRC/styles/phonwa-landing.css" "$ROOT/styles/phonwa-landing.css"
cp "$SRC/public/styles.css" "$ROOT/public/styles.css"
cp "$SRC/public/favicon.ico" "$SRC/public/favicon.svg" "$SRC/public/favicon-32.png" \
  "$SRC/public/apple-touch-icon.png" "$SRC/public/phonwa-logo.svg" "$ROOT/public/"
rm -rf "$ROOT/public/phonwa" "$ROOT/public/demos"
cp -R "$SRC/public/phonwa" "$ROOT/public/phonwa"
cp -R "$SRC/public/demos" "$ROOT/public/demos"

# Keep Tailwind content paths aligned with the marketing surface.
cp "$SRC/tailwind.config.js" "$ROOT/tailwind.config.js"
cp "$SRC/postcss.config.js" "$ROOT/postcss.config.js"
cp "$SRC/tsconfig.json" "$ROOT/tsconfig.json"

echo "Synced marketing sources from $SRC"
