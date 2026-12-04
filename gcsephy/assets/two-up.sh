#!/bin/sh
# Make a landscape 2-up copy of a booklet whose last page is its mark scheme: two A4 pages per sheet,
# with a blank page added before the mark scheme when needed, so the mark scheme is on a sheet of its own.
# Usage: sh two-up.sh "booklet.pdf" "booklet (2-up).pdf". Needs pdfjam (TeX Live) and Ghostscript.
in="$1"; out="$2"
command -v pdfjam >/dev/null || { echo "pdfjam not found: skipped $out"; exit 0; }
n=$(gs -q -dNODISPLAY -dNOSAFER -c "($in) (r) file runpdfbegin pdfpagecount = quit" 2>/dev/null)
case "$n" in ''|*[!0-9]*) echo "Could not count the pages of $in: skipped $out"; exit 0 ;; esac
if [ $((n % 2)) -eq 0 ]; then pages="1-$((n - 1)),{},$n"; else pages="1-$n"; fi
pdfjam --nup 2x1 --landscape --a4paper --quiet "$in" "$pages" -o "$out" && echo "Wrote $out"
