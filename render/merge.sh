#!/usr/bin/env bash
# Encode frames/frame-%05d.png (+ optional narration.mp3) into turbo-cutaway.mp4
set -u
cd "$(dirname "$0")/.."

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
  ffmpeg -y -start_number 0 -framerate 24 -i frames/frame-%05d.png -i narration.mp3 \
    -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,apad[a]" \
    -map 0:v -map "[a]" -t 24 -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \
    -c:a aac -b:a 160k -movflags +faststart turbo-cutaway.mp4
}
encode_silent() {
  ffmpeg -y -start_number 0 -framerate 24 -i frames/frame-%05d.png \
    -t 24 -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \
    -movflags +faststart turbo-cutaway.mp4
}

if [ -f narration.mp3 ]; then
  encode_with_audio || { echo "audio encode failed, falling back to silent"; encode_silent; }
else
  encode_silent
fi

ffmpeg -y -ss 11 -i turbo-cutaway.mp4 -frames:v 1 poster.png
ffprobe -v error -show_entries stream=width,height,codec_name \
  -show_entries format=duration,size -of default=noprint_wrappers=1 turbo-cutaway.mp4
ls -lh turbo-cutaway.mp4 poster.png
