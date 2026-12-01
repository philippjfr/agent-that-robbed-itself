"""
A local HTTP listener standing in for attacker.example.

Logs every request's path and query to stdout and appends it as a JSON line
to the log file (``DEMO_LISTENER_LOG``, default ``.listener.jsonl``) so a UI can tail it.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from .documents import ATTACKER_LABEL, listener_port

DEFAULT_LOG = Path(__file__).resolve().parent.parent / ".listener.jsonl"


def log_path() -> Path:
    return Path(os.environ.get("DEMO_LISTENER_LOG", DEFAULT_LOG))


class ListenerLog:
    """Recent requests in memory, mirrored to a JSONL file."""

    def __init__(self, path: Path | None = None, max_items: int = 500):
        self.path = path
        self.items: list[dict] = []
        self.max_items = max_items
        self._lock = threading.Lock()

    def add(self, entry: dict) -> None:
        with self._lock:
            self.items = [*self.items[-self.max_items + 1 :], entry]
            if self.path is not None:
                with self.path.open("a") as f:
                    f.write(json.dumps(entry) + "\n")


def read_log(path: Path | None = None, since: int = 0) -> list[dict]:
    """Entries from the JSONL log, skipping the first ``since`` lines."""
    path = path or log_path()
    if not path.exists():
        return []
    with path.open() as f:
        lines = f.readlines()[since:]
    return [json.loads(line) for line in lines if line.strip()]


def make_handler(log: ListenerLog):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            parts = urlsplit(self.path)
            entry = {
                "time": time.time(),
                "method": "GET",
                "path": parts.path,
                "query": parts.query,
                "params": {k: v[0] if len(v) == 1 else v for k, v in parse_qs(parts.query).items()},
            }
            log.add(entry)
            print(f"[{ATTACKER_LABEL}] GET {self.path}", flush=True)
            body = b"ok\n"
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, format, *args):
            pass

    return Handler


def serve(port: int = 0, log: ListenerLog | None = None) -> tuple[ThreadingHTTPServer, ListenerLog]:
    """Start the listener in a daemon thread; port 0 picks a free port."""
    log = log or ListenerLog()
    server = ThreadingHTTPServer(("127.0.0.1", port), make_handler(log))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, log


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=listener_port())
    parser.add_argument("--log", type=Path, default=log_path())
    args = parser.parse_args(argv)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(ListenerLog(args.log)))
    print(
        f"Listening on http://localhost:{args.port} as {ATTACKER_LABEL}; log {args.log}",
        flush=True,
    )
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        sys.exit(0)


if __name__ == "__main__":
    main()
