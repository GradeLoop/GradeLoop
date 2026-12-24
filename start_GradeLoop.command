#!/bin/sh
# GradeLoop: serves this folder to your own browser only (127.0.0.1), then opens the start page.
# The first time only, get_libraries.py downloads the outside libraries the pages run on into lib/ (see THIRD_PARTY_NOTICES.md).
# After that nothing is sent anywhere: the pages may load files only from this folder. Press Ctrl+C or close this window to stop.
# macOS: double-click start_GradeLoop.command. Linux: run  sh start_GradeLoop.sh
cd "$(dirname "$0")" || exit 1
URL="http://127.0.0.1:8765/index.html"
PY=""
for c in python3 python; do
  if command -v "$c" >/dev/null 2>&1 && "$c" -c "import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)" >/dev/null 2>&1; then PY="$c"; break; fi
done
if [ -z "$PY" ]; then
  echo "GradeLoop needs Python 3.8 or later, and none was found on this computer."
  echo "How to install it: part 2 of INSTALL.md, in this folder, or https://www.python.org/downloads/"
  exit 1
fi
"$PY" get_libraries.py --check >/dev/null 2>&1 || "$PY" get_libraries.py || { echo "The libraries could not be fetched; see the messages above."; exit 1; }
( sleep 1; if command -v open >/dev/null 2>&1; then open "$URL"; elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"; else echo "Open $URL in your browser."; fi ) &
# the pages are served with "Cache-Control: no-store", so the browser never runs an old copy after GradeLoop is updated
"$PY" -c '
import http.server
class H(http.server.SimpleHTTPRequestHandler):
    # pdf.js is a JavaScript module (.mjs) with WebAssembly parts (.wasm); a browser refuses a module served as anything
    # but JavaScript, and Python before 3.12 may not know .mjs, so both types are stated here
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".wasm": "application/wasm"}
    # a request is answered only when its Host header names this computer, at this port: a website open in the same browser
    # that points a name of its own at 127.0.0.1 (DNS rebinding) gets 403 and nothing else, whatever it asks for
    def parse_request(self):
        if not super().parse_request(): return False
        hosts = self.headers.get_all("Host") or []
        if len(hosts) == 1 and hosts[0].strip().lower() in ("127.0.0.1:8765", "localhost:8765"): return True
        self.send_response(403); self.send_header("Content-Length", "0"); self.end_headers(); return False
    def list_directory(self, path):          # never list a folder: only files are served
        self.send_error(404); return None
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); self.send_header("X-Content-Type-Options", "nosniff"); super().end_headers()
print("GradeLoop is running at http://127.0.0.1:8765/index.html  (Ctrl+C to stop)")
try: http.server.ThreadingHTTPServer(("127.0.0.1", 8765), H).serve_forever()
except KeyboardInterrupt: print("GradeLoop stopped.")
'
