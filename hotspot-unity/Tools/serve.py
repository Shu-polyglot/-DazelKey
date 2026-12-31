#!/usr/bin/env python3
"""Shows Build/web on http://localhost:8080 with the same headers as Vercel. usage: Tools/serve.py [port]"""
import http.server, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Build", "web"))
KIND = {".wasm.br": "application/wasm", ".js.br": "application/javascript", ".data.br": "application/octet-stream"}
class H(http.server.SimpleHTTPRequestHandler):
    def guess_type(self, path): return next((v for k, v in KIND.items() if path.endswith(k)), super().guess_type(path))
    def end_headers(self):
        if self.path.split("?")[0].endswith(".br"): self.send_header("Content-Encoding", "br")
        super().end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8080), H).serve_forever()
