#!/bin/sh
# Fetches the instrument recordings the songs are played on, into the current folder (about 1.5 GB).
set -e
mkdir -p fl
for i in acoustic_bass acoustic_guitar_steel banjo drawbar_organ electric_bass_finger electric_guitar_clean distortion_guitar taiko_drum tremolo_strings cello \
  electric_guitar_jazz electric_guitar_muted electric_piano_1 fiddle harmonica overdriven_guitar; do
  [ -s "fl/$i.js" ] || curl -fL -o "fl/$i.js" "https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/$i-mp3.js"
done
[ -d vd ] || git clone --depth 1 https://github.com/sfzinstruments/virtuosity_drums.git vd
