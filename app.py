"""
CrediControl Python 3.10 Backend Entry Point
Runs thread-safe HTTP REST API server on http://127.0.0.1:5000
"""
import json
import sys
import os
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

from backend.routes import handle_request

HOST = '127.0.0.1'
PORT = 5000

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    """Handle requests in a separate thread."""
    daemon_threads = True

class RequestHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Clean logging
        sys.stdout.write(f"[Python API] {self.command} {self.path} -> {args[0]}\n")
        sys.stdout.flush()

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def _process_request(self, method: str):
        content_length = int(self.headers.get('Content-Length', 0))
        body_bytes = self.rfile.read(content_length) if content_length > 0 else b''
        
        status, headers, response_data = handle_request(method, self.path, body_bytes)
        
        self.send_response(status)
        for key, val in headers.items():
            self.send_header(key, val)
        self.end_headers()
        
        response_bytes = json.dumps(response_data, ensure_ascii=False).encode('utf-8')
        self.wfile.write(response_bytes)

    def do_GET(self):
        self._process_request('GET')

    def do_POST(self):
        self._process_request('POST')

    def do_PUT(self):
        self._process_request('PUT')

    def do_DELETE(self):
        self._process_request('DELETE')

def main():
    server_address = (HOST, PORT)
    httpd = ThreadedHTTPServer(server_address, RequestHandler)
    print(f"🐍 [Python 3.10 Backend] Servidor activo en http://{HOST}:{PORT}")
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n🐍 [Python Backend] Servidor detenido.")
        httpd.server_close()

if __name__ == '__main__':
    main()
