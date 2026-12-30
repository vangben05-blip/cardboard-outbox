#!/bin/bash
# tools/sheet.sh DIR OUT.jpg COLS : contact sheet, in story order
ffmpeg -v error -y -pattern_type glob -i "$1/*.jpeg" -vf "scale=360:-1,tile=$3" -q:v 3 "$2"
