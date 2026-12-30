#!/bin/zsh
# Render pieces one at a time: two Cycles jobs at once exhaust GPU memory on 16 GB Macs.
# usage: render.sh "frame.py L 400 128 normals" "rose.py 5 lit 320 128" ...
cd ${0:a:h}/scripts
failed=0
for job in "$@"; do
  a=(${=job}); s=$SECONDS; log=$(mktemp)
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P $a[1] -- ${a[2,-1]} > $log 2>&1
  code=$?
  echo "$job: exit $code, $((SECONDS-s))s"
  if (( code )); then failed=1; grep -E 'Error|line [0-9]+' $log | tail -6; fi
  rm -f $log
done
exit $failed
