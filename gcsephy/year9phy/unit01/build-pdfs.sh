#!/bin/sh
# Rebuild the student workbook (three parts) and their answer editions, and the Unit review with its 2-up copy, with headless Chrome.
# Serve the repository root first:  python3 -m http.server 8000
# Then run from this folder:        sh build-pdfs.sh
# Headless Chrome may not exit after printing, so each job is stopped once its PDF is written.
# Ghostscript, if installed, checks that each answer edition has as many pages as its student edition.
BASE="${BASE:-http://localhost:8000/gcsephy/year9phy/unit01}"
PARTS="1:1-2 2:3-5 3:6-8" # part:lessons, as parts in assets/book.js
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
COMPRESS="$(dirname "$0")/../../assets/compress-pdfs.sh"
OUT="${OUT:-pdf}"
mkdir -p "$OUT"
NAME="Y09 - Unit 01 - Work Like a Physicist"

pages() { gs -q -dNODISPLAY -dNOSAFER -c "($1) (r) file runpdfbegin pdfpagecount = quit" 2>/dev/null || echo "?"; }

pdf() { # output, url, attempt
  profile="$(mktemp -d)"
  tmp="$profile/out.pdf"
  "$CHROME" --headless --disable-gpu --no-pdf-header-footer --user-data-dir="$profile" \
    --virtual-time-budget=10000 --print-to-pdf="$tmp" "$2" >/dev/null 2>&1 &
  pid=$!
  i=0
  while [ ! -s "$tmp" ] && [ $i -lt 120 ]; do sleep 1; i=$((i + 1)); done
  sleep 2
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  # Now and then Chrome prints before the page is built, giving a one-page PDF: try again (up to three times).
  if [ -s "$tmp" ] && [ "$(pages "$tmp")" != "1" ]; then mv "$tmp" "$1"; echo "Wrote $1 ($(pages "$1") pages)"; sh "$COMPRESS" "$1"; rm -rf "$profile"
  elif [ "${3:-1}" -lt 3 ]; then rm -rf "$profile"; pdf "$1" "$2" $(( ${3:-1} + 1 ))
  else echo "FAILED: $1"; rm -rf "$profile"; fi
}

same() { # student, answers
  [ "$(pages "$1")" = "$(pages "$2")" ] || echo "WARNING: $2 has a different page count from its student edition."
}

# ONLY_REVIEW=1 builds just the Unit review and its 2-up copy; ONLY_PART=2 builds just that part of the workbook.
if [ -z "$ONLY_REVIEW" ]; then
  for p in $PARTS; do
    n="${p%%:*}"; name="$OUT/$NAME (Part $n)"
    [ -n "$ONLY_PART" ] && [ "$ONLY_PART" != "$n" ] && continue
    pdf "$name.pdf" "$BASE/workbook.html?part=$n"
    pdf "$name (Ans).pdf" "$BASE/workbook.html?part=$n&answers"
    same "$name.pdf" "$name (Ans).pdf"
  done
fi
[ -n "$ONLY_PART" ] && exit 0
# The Unit review has its mark scheme on the last page, so it has no answer edition; it also gets a 2-up copy.
pdf "$OUT/$NAME (Unit Review).pdf" "$BASE/workbook.html?review"
sh "$(dirname "$0")/../../assets/two-up.sh" "$OUT/$NAME (Unit Review).pdf" "$OUT/$NAME (Unit Review) (2-up).pdf"
