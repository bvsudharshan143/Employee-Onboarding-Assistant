#!/usr/bin/env python3
"""
Simple HTTP Server for HealthLock Dashboard
Run this script to serve the frontend on http://localhost:8000
"""

import http.server
import socketserver
import os
from pathlib import Path

PORT = 8000
FRONTEND_DIR = Path(__file__).parent / "frontend"

class FrontendHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)
    
    def end_headers(self):
        # Add CORS headers for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        super().end_headers()

if __name__ == "__main__":
    os.chdir(FRONTEND_DIR)
    with socketserver.TCPServer(("", PORT), FrontendHandler) as httpd:
        print(f"[OK] HealthLock Dashboard server running at http://localhost:{PORT}")
        print(f"[OK] Serving files from: {FRONTEND_DIR}")
        print(f"[OK] Press Ctrl+C to stop")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n[OK] Server stopped")
