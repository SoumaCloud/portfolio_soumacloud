#!/bin/bash
# Packs what tools/stage.py rendered into shots/ for the site: public/stage/. Give names to pack only those: bash tools/stage.sh sea tabs
set -e; cd "$(dirname "$0")/.."; mkdir -p public/stage
film="-c:v libx264 -preset slower -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an"
even="scale=out_color_matrix=bt709:out_range=tv"
for what in ${@:-sea sky sun tabs planets}; do case $what in
  sea) ffmpeg -v error -y -framerate 24 -i shots/sea/%03d.png -vf "$even" $film -crf 23 public/stage/sea.mp4
       ffmpeg -v error -y -framerate 24 -i shots/sea/%03d.png -vf "scale=800:152,$even" $film -crf 26 public/stage/sea-s.mp4
       cwebp -quiet -q 82 shots/sea/000.png -o public/stage/sea.webp ;;
  sky) cwebp -quiet -q 95 -m 6 -resize 2048 0 shots/clouds.png -o public/stage/clouds.webp ;;
  sun) cwebp -quiet -q 80 -resize 1024 0 shots/sun.png -o public/stage/sun.webp ;;
  # each planet as a whole map, and all of them small on one sheet for the ring
  planets) all=(baid avents redshot clobber hunkledger ayuvox akte); for p in ${all[@]}; do cwebp -quiet -m 6 -q 76 shots/planets/$p.png -o public/stage/planet-$p.webp; done
       ffmpeg -v error -y $(printf -- '-i shots/planets/%s.png ' ${all[@]}) -filter_complex "vstack=${#all[@]},scale=512:-1:flags=area" -frames:v 1 shots/planets.png; cwebp -quiet -m 6 -q 84 shots/planets.png -o public/stage/planets.webp ;;
  # six angles side by side in every row, three tabs in each: that way the sheet stays under 4096 pixels, which every graphics chip takes
  tabs) ffmpeg -v error -y -framerate 1 -i shots/tabs/%03d.png -vf "scale=432:-1:flags=lanczos,tile=6x7:color=black@0" -frames:v 1 shots/tabs.png; cwebp -quiet -m 6 -q 78 -alpha_q 60 shots/tabs.png -o public/stage/tabs.webp ;;
esac; done; ls -la public/stage | awk 'NR>3{print $5,$9}'
