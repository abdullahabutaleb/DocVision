#!/usr/bin/env bash
set -euo pipefail
destination=${1:?Pass an existing destination directory}
[[ -d "$destination" && ! -e "$destination/model.pt" ]] || { echo 'Destination must exist and contain no model.pt.' >&2; exit 1; }
temporary=$(mktemp -d)
trap 'rm -rf "$temporary"' EXIT
curl -fsSL --retry 3 -o "$temporary/artifacts.zip" https://github.com/abdullahabutaleb/DocVision/releases/download/v3.0.0-phase3-e05/docvision-phase3-e05-artifacts.zip
printf '%s  %s\n' a86c8ed9c6b17e5e81f502d1afce56a48d47bbbfcc6d397db3db542a330bcb2a "$temporary/artifacts.zip" | sha256sum -c -
python3 - "$temporary/artifacts.zip" "$temporary/model.pt" <<'PY'
import shutil, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as archive:
    with archive.open('model/best.pt') as source, open(sys.argv[2], 'wb') as target:
        shutil.copyfileobj(source, target)
PY
printf '%s  %s\n' 7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664 "$temporary/model.pt" | sha256sum -c -
cp "$temporary/model.pt" "$destination/model.pt"
