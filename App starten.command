#!/bin/zsh
cd "$(dirname "$0")"
PORT=8765
echo "Starte Nachrichten & E-Mail Studio auf http://127.0.0.1:$PORT ..."
(sleep 1 && open "http://127.0.0.1:$PORT") &
python3 -m http.server "$PORT" --bind 127.0.0.1
