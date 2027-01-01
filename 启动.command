#!/bin/bash
cd "$(dirname "$0")" || exit 1
# Kill any stale server on 8123 (a leftover server serves stale files forever)
pkill -f 'http.server 8123' 2>/dev/null
sleep 1
# Serve with no-cache headers so the browser always gets the newest files
python3 -c "
import http.server, functools
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1', 8123), H).serve_forever()
" &
sleep 2
curl -s -o /dev/null http://127.0.0.1:8123/index.html || exit 1
open "http://127.0.0.1:8123/index.html?v=$(date +%s)"
