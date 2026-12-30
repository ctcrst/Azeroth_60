#!/bin/bash
cd "$(dirname "$0")"
PORT=8123
if ! curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$PORT/index.html"; then
  nohup python3 -m http.server $PORT --bind 127.0.0.1 > /dev/null 2>&1 &
  disown
  for i in 1 2 3 4 5 6 7 8 9 10; do
    curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$PORT/index.html" && break
    sleep 1
  done
fi
open "http://127.0.0.1:$PORT/index.html?v=$(date +%s)"
