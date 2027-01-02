#!/bin/bash
cd "$(dirname "$0")" || exit 1
python3 build_multi.py >/dev/null || exit 1
# Kill whatever is listening on 8123 (old server keeps serving stale files)
lsof -ti :8123 -sTCP:LISTEN 2>/dev/null | xargs kill 2>/dev/null
sleep 1
python3 -c "
import http.server
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1', 8123), H).serve_forever()
" >/dev/null 2>&1 & disown
sleep 2
curl -s -o /dev/null http://127.0.0.1:8123/index.html || exit 1
open "http://127.0.0.1:8123/index.html?v=$(date +%s)"
