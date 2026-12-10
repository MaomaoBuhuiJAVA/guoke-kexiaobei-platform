#!/usr/bin/env bash
# Package the pinned upstream FFmpeg, its ELF loader and dependencies.
# No package installation, ffmpeg download or ABI assumptions on the ECS host.
set -euo pipefail
out=$(realpath -m "${1:?output directory required}")
work=$(mktemp -d)
cd "$work"
# Upstream FFmpeg n9.0.2, pinned to the dereferenced release commit.
commit=946fcce07b6dcd0331c8cc609192aeff5e1924f8
git init -q
git fetch --depth=1 https://github.com/FFmpeg/FFmpeg.git "$commit"
git checkout -q --detach FETCH_HEAD
test "$(git rev-parse HEAD)" = "$commit"
# Build only the readers, codecs and filters required by uploads, not desktop/GUI dependencies.
./configure --disable-autodetect --disable-everything --disable-network --disable-doc --disable-debug --disable-ffplay --disable-avdevice --enable-gpl --enable-libx264 \
  --enable-protocol=file,pipe,fd --enable-demuxer=mov,matroska,avi --enable-muxer=mp4,framemd5,image2 \
  --enable-parser=h264,hevc,vp8,vp9,av1,mpeg4video,aac,opus,mpegaudio --enable-decoder=h264,hevc,vp8,vp9,av1,mpeg4,mjpeg,aac,opus,vorbis,mp3,ac3,pcm_s16le,pcm_s24le \
  --enable-encoder=libx264,aac,rawvideo,mjpeg --enable-filter=scale,setsar,format,aformat,aresample,transpose,hflip,vflip,rotate,buffer,buffersink,abuffer,abuffersink,null,anull --enable-bsf=aac_adtstoasc
make -j"$(nproc)" ffmpeg ffprobe
mkdir -p "$out/lib" "$out/bin"
for name in ffmpeg ffprobe; do
  binary=./$name
  cp "$binary" "$out/bin/$name"
  deps=$(ldd "$binary")
  if grep -q 'not found' <<< "$deps"; then exit 1; fi
  while read -r lib; do if [[ ! -e "$out/lib/${lib##*/}" ]]; then cp -L "$lib" "$out/lib/"; fi; done < <(awk '$2 == "=>" && $3 ~ /^\// {print $3}' <<< "$deps" | sort -u)
  loader=$(awk '$1 ~ /^\/.*ld-linux/ {print $1}' <<< "$deps")
  test -n "$loader"
  cp -L "$loader" "$out/bin/loader"
  cat > "$out/$name" <<EOF
#!/bin/sh
base=\$(dirname "\$0")
exec "\$base/bin/loader" --library-path "\$base/lib" "\$base/bin/$name" "\$@"
EOF
  chmod 755 "$out/$name"
  "$out/$name" -version >/dev/null
done
