cd $(dirname $0)/..; run(){ timeout 100 node tools/shot.js "$@" 2>&1 | grep -v ReadPixels | head -20; }
for a in "$@"; do run $a & done; wait
