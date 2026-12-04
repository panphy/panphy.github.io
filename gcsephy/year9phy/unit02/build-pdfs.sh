#!/bin/sh
# Rebuild the student workbook (three parts) and their answer editions, and the Unit review with its 2-up copy, with headless Chrome,
# and the Revision exercises (one PDF, mark scheme on the last page) with a landscape 2-up copy.
# Serve the repository root first:  python3 -m http.server 8000
# Then run from this folder:        sh build-pdfs.sh
# MathJax is fetched from a CDN, so the build needs a network connection.
# Headless Chrome may not exit after printing, so each job is stopped once its PDF is written.
BASE="${BASE:-http://localhost:8000/gcsephy/year9phy/unit02}"
PARTS="1:1-3 2:4-6 3:7-9" # part:lessons, as parts in assets/book.js
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
COMPRESS="$(dirname "$0")/../../assets/compress-pdfs.sh"
OUT="${OUT:-pdf}"
mkdir -p "$OUT"
NAME="Y09 - Unit 02 - Energy"

pdf() { # output, url, attempt
  profile="$(mktemp -d)"
  tmp="$profile/out.pdf"
  "$CHROME" --headless --disable-gpu --no-pdf-header-footer --user-data-dir="$profile" \
    --virtual-time-budget=20000 --print-to-pdf="$tmp" "$2" >/dev/null 2>&1 &
  pid=$!
  i=0
  while [ ! -s "$tmp" ] && [ $i -lt 120 ]; do sleep 1; i=$((i + 1)); done
  sleep 2
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  # A print taken before MathJax arrives is tiny; try again (up to three times).
  if [ "$(wc -c < "$tmp" 2>/dev/null || echo 0)" -gt 200000 ]; then mv "$tmp" "$1"; echo "Wrote $1"; sh "$COMPRESS" "$1"; rm -rf "$profile"
  elif [ "${3:-1}" -lt 3 ]; then rm -rf "$profile"; pdf "$1" "$2" $(( ${3:-1} + 1 ))
  else echo "FAILED: $1"; rm -rf "$profile"; fi
}

revision() { # the Revision exercises, then two pages to each landscape A4 sheet (pdfjam, from TeX Live)
  pdf "$OUT/$NAME (Revision Exercises).pdf" "$BASE/workbook.html?revision"
  if command -v pdfjam >/dev/null; then
    pdfjam --nup 2x1 --landscape --a4paper --quiet "$OUT/$NAME (Revision Exercises).pdf" -o "$OUT/$NAME (Revision Exercises) (2-up).pdf" && echo "Wrote $OUT/$NAME (Revision Exercises) (2-up).pdf"
  else echo "pdfjam not found: skipped the 2-up Revision exercises"; fi
}

# ONLY_REVISION=1 builds just the Revision exercises and their 2-up copy.
if [ -n "$ONLY_REVISION" ]; then revision; exit 0; fi
# ONLY_REVIEW=1 builds just the Unit review and its 2-up copy; ONLY_ANSWERS=1 skips both student editions.
# ONLY_PART=2 builds just that part of the workbook.
if [ -z "$ONLY_REVIEW" ]; then
  for p in $PARTS; do
    n="${p%%:*}"; name="$OUT/$NAME (Part $n)"
    [ -n "$ONLY_PART" ] && [ "$ONLY_PART" != "$n" ] && continue
    [ -z "$ONLY_ANSWERS" ] && pdf "$name.pdf" "$BASE/workbook.html?part=$n"
    pdf "$name (Ans).pdf" "$BASE/workbook.html?part=$n&answers"
  done
fi
[ -n "$ONLY_PART" ] && exit 0
# The Unit review has its mark scheme on the last page, so it has no answer edition; it also gets a 2-up copy.
if [ -z "$ONLY_ANSWERS" ]; then
  pdf "$OUT/$NAME (Unit Review).pdf" "$BASE/workbook.html?review"
  sh "$(dirname "$0")/../../assets/two-up.sh" "$OUT/$NAME (Unit Review).pdf" "$OUT/$NAME (Unit Review) (2-up).pdf"
fi
[ -z "$ONLY_REVIEW" ] && [ -z "$ONLY_ANSWERS" ] && revision
exit 0
