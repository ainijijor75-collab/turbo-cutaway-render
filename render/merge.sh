#!/usr/bin/env bash
# Encode frames/frame-%05d.png (+ optional narration.mp3) into <scene>.mp4
# Usage: bash render/merge.sh [scene]   (default: turbo)
set -u
cd "$(dirname "$0")/.."
SCENE="${1:-turbo}"
CFG="scenes/${SCENE}/config.json"

read_cfg() {
  python3 -c "import json,sys; c=json.load(open('$CFG')); print(c.get('$1', '$2'))" 2>/dev/null || echo "$2"
}
DURATION=$(read_cfg duration 24)
FPS=$(read_cfg fps 24)
OUT="${SCENE}.mp4"
POSTER="${SCENE}-poster.png"
echo "scene=${SCENE} duration=${DURATION}s fps=${FPS} out=${OUT}"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found, installing..."
  sudo apt-get update -qq
  sudo apt-get install -y -qq ffmpeg
fi
ffmpeg -version | head -1

# Validate narration; drop it if missing/corrupt/too short so encode never dies on audio.
if [ -f narration.mp3 ]; then
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 narration.mp3 2>/dev/null || echo 0)
  echo "narration duration: ${DUR:-0}s, size: $(stat -c%s narration.mp3) bytes"
  awk "BEGIN{exit !($DUR > 5)}" 2>/dev/null || { echo "narration invalid, removing"; rm -f narration.mp3; }
fi

encode_with_audio() {
  ffmpeg -y -start_number 0 -framerate "$FPS" -i frames/frame-%05d.png -i narration.mp3 \
    -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,apad[a]" \
    -map 0:v -map "[a]" -t "$DURATION" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \
    -c:a aac -b:a 160k -movflags +faststart "$OUT"
}
encode_silent() {
  ffmpeg -y -start_number 0 -framerate "$FPS" -i frames/frame-%05d.png \
    -t "$DURATION" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \
    -movflags +faststart "$OUT"
}

if [ -f narration.mp3 ]; then
  encode_with_audio || { echo "audio encode failed, falling back to silent"; encode_silent; }
else
  encode_silent
fi

POSTER_AT=$(python3 -c "print(max(0, $DURATION / 2 - 1))")
ffmpeg -y -ss "$POSTER_AT" -i "$OUT" -frames:v 1 "$POSTER"
ffprobe -v error -show_entries stream=width,height,codec_name \
  -show_entries format=duration,size -of default=noprint_wrappers=1 "$OUT"
ls -lh "$OUT" "$POSTER"
