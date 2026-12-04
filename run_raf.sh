#!/usr/bin/env bash
set -e

DIR="/Users/lucianbordei/Desktop/raf-clean"
REV_KIT="$DIR/_revisions/6a31e433-cd94-4584-8dbc-4f9d2f9274f1/kit"
KIT_FONTS="$DIR/kit/fonts"
ART_LOCAL="$DIR/art/local"

mkdir -p "$REV_KIT" "$KIT_FONTS" "$ART_LOCAL"

# Copiază modulele JS în structura exactă cerută de browser
for f in api.js art-placement.js art.js core.js presentation-observation.js reel-frame.js reel-source.js reels.js stage-layout.js stylized.js; do
  if [ -f "$DIR/$f" ]; then
    cp "$DIR/$f" "$REV_KIT/$f"
    cp "$DIR/$f" "$DIR/kit/$f"
  elif [ -f "$DIR/kit/$f" ]; then
    cp "$DIR/kit/$f" "$DIR/$f"
    cp "$DIR/kit/$f" "$REV_KIT/$f"
  fi
done

# Copiază fontul space-grotesk.woff2 în /kit/fonts/
if [ -f "$DIR/fonts/space-grotesk.woff2" ]; then
  cp "$DIR/fonts/space-grotesk.woff2" "$KIT_FONTS/space-grotesk.woff2"
elif [ -f "$DIR/space-grotesk.woff2" ]; then
  cp "$DIR/space-grotesk.woff2" "$KIT_FONTS/space-grotesk.woff2"
fi

# Copiază nicu.png și în /art/local/
if [ -f "$DIR/nicu.png" ] && [ ! -f "$ART_LOCAL/nicu.png" ]; then
  cp "$DIR/nicu.png" "$ART_LOCAL/nicu.png"
fi

# Eliberează portul 8000 dacă este ocupat
PIDS=$(lsof -ti:8000 2>/dev/null || true)
if [ -n "$PIDS" ]; then
  kill -9 $PIDS 2>/dev/null || true
  sleep 0.5
fi

echo "Pornește serverul din: $DIR"
echo "Deschide: http://localhost:8000"
exec python3 "$DIR/server.py"
