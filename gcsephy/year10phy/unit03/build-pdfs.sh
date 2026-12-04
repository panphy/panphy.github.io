#!/bin/sh
# Rebuild the workbook PDFs from workbook.html with headless Chrome.
# Serve the repository root first:  python3 -m http.server 8000
# Then run from this folder:        sh build-pdfs.sh
# To rebuild only some booklets, name them: sh build-pdfs.sh p1 p3 review (p1-p4 are the four parts)
# Headless Chrome may not exit after printing, so each job is stopped once its PDF is written.
BASE="${BASE:-http://localhost:8000/gcsephy/year10phy/unit03}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
COMPRESS="$(dirname "$0")/../../assets/compress-pdfs.sh"
OUT="pdf"
mkdir -p "$OUT"

pdf() { # output, url, text the PDF title must contain; retries when Chrome prints before the
  # scripts or fonts are ready, or prints the wrong booklet
  for attempt in 1 2 3; do
    print_once "$1" "$2"
    # The deck figures use web fonts: a fallback to Georgia means they had not loaded.
    if [ -s "$1" ] && [ "$(wc -c < "$1")" -gt 50000 ] && ! strings "$1" | grep -q "+Georgia" \
      && strings "$1" | grep "/Title" | grep -q "$3"; then sh "$COMPRESS" "$1"; return 0; fi
    echo "Retrying $1"; sleep 3
  done
  echo "FAILED: $1"
}

print_once() { # output, url
  profile="$(mktemp -d)"
  tmp="$profile/out.pdf"
  "$CHROME" --headless --disable-gpu --no-pdf-header-footer --user-data-dir="$profile" \
    --virtual-time-budget=10000 --print-to-pdf="$tmp" "$2" >/dev/null 2>&1 &
  pid=$!
  i=0
  while [ ! -s "$tmp" ] && [ $i -lt 90 ]; do sleep 1; i=$((i + 1)); done
  # Chrome writes the file in pieces: wait until its size stops changing.
  last=-1
  size=$(wc -c < "$tmp" 2>/dev/null || echo 0)
  while [ "$size" != "$last" ]; do last=$size; sleep 2; size=$(wc -c < "$tmp" 2>/dev/null || echo 0); done
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null
  if [ -s "$tmp" ]; then mv "$tmp" "$1"; echo "Wrote $1"; fi
  rm -rf "$profile"
}

wanted() { [ -z "$ONLY" ] || case " $ONLY " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }

booklet() { # key (lesson number or "review"), file name, query, expected title text
  wanted "$1" || return 0
  pdf "$OUT/$2.pdf" "$BASE/workbook.html?$3" "$4"
  pdf "$OUT/$2 (Ans).pdf" "$BASE/workbook.html?$3&answers" "$4.*Ans"
}

part() { # number (as parts in assets/book.js)
  booklet "p$1" "Y10 - Unit 03 - Atoms and Nuclear Radiation (Part $1)" "part=$1" "Part $1"
}

ONLY="$*"
part 1
part 2
part 3
part 4
# The Unit review has its mark scheme on the last page, so it has no answer edition; it also gets a 2-up copy.
if wanted review; then
  pdf "$OUT/Y10 - Unit 03 - Atoms and Nuclear Radiation (Unit Review).pdf" "$BASE/workbook.html?review" "Unit Review"
  sh "$(dirname "$0")/../../assets/two-up.sh" "$OUT/Y10 - Unit 03 - Atoms and Nuclear Radiation (Unit Review).pdf" "$OUT/Y10 - Unit 03 - Atoms and Nuclear Radiation (Unit Review) (2-up).pdf"
fi
