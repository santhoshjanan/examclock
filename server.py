#!/usr/bin/env python3
"""Exam clock server. Run: python3 server.py   (TV: /   phone: /settings)"""
import json, os, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("EXAMCLOCK_DATA", ROOT / "data" / "exam.json"))
PAGES = {
    "/": ("tv.html", "text/html"),
    "/settings": ("settings.html", "text/html"),
    "/static/clock.js": ("clock.js", "text/javascript"),
}
LOCK = threading.Lock()


def load():
    try:
        return clean(json.loads(DATA.read_text()))
    except (OSError, ValueError):
        return None


def clean(e):
    if not isinstance(e, dict):
        raise ValueError("Expected an exam")
    name, start, dur, tz = (e.get(k) for k in ("name", "startMs", "durationMin", "tz"))
    if not isinstance(name, str) or len(name.strip()) > 60:
        raise ValueError("Exam name must be 60 characters or fewer")
    if type(start) is not int or start < 0:
        raise ValueError("Invalid start time")
    if type(dur) is not int or not 1 <= dur <= 600:
        raise ValueError("Duration must be between 1 minute and 10 hours")
    if not isinstance(tz, str) or not 1 <= len(tz) <= 64:
        raise ValueError("Invalid timezone")
    return {"name": name.strip() or "Mock exam", "startMs": start, "durationMin": dur, "tz": tz}


def save(exam):
    DATA.parent.mkdir(parents=True, exist_ok=True)
    tmp = DATA.with_suffix(".tmp")
    with open(tmp, "w") as f:
        json.dump(exam, f)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, DATA)


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, ctype="application/json"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def state(self):
        with LOCK:
            exam = load()
        self.reply(200, {"exam": exam, "nowMs": int(time.time() * 1000)})

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/exam":
            self.state()
        elif path in PAGES:
            name, ctype = PAGES[path]
            self.reply(200, (ROOT / "static" / name).read_bytes(), ctype)
        else:
            self.reply(404, {"error": "Not found"})

    def do_PUT(self):
        if self.path != "/api/exam":
            return self.reply(404, {"error": "Not found"})
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 4096:
                self.close_connection = True
                raise ValueError("Invalid request size")
            exam = clean(json.loads(self.rfile.read(size)))
        except ValueError as err:
            return self.reply(400, {"error": str(err)})
        with LOCK:
            save(exam)
        self.state()

    def do_DELETE(self):
        if self.path != "/api/exam":
            return self.reply(404, {"error": "Not found"})
        with LOCK:
            save(None)
        self.state()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    host = os.environ.get("EXAMCLOCK_HOST", "0.0.0.0")
    port = int(os.environ.get("EXAMCLOCK_PORT", "8080"))
    print("Exam clock on port", port, "- TV: /  phone: /settings", flush=True)
    ThreadingHTTPServer((host, port), Handler).serve_forever()
