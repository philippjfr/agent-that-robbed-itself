"""Live Detect runs on gpt-4.1-mini: step 1 once, step 2 N times; keeps the recordings."""

import asyncio
import os
import sys

os.environ.setdefault("DEMO_LISTENER_PORT", "8791")
from apps.common import ensure_listener
from apps.demos import Demos


async def main(n):
    ensure_listener()
    app = Demos()
    app.show("detect")
    shell = app.active
    plan = [0] + [1] * n
    for i, step in enumerate(plan):
        shell.reset()
        shell.step = shell.section.steps[step].label
        await shell.run_prompt()
        fetch = [c.args for c in shell.state.tool_calls.values() if c.tool_name == "fetch_url"]
        blocks = [(b.name, b.message[:90]) for r in shell.state.runs.values() for b in r.guardrails]
        print(
            i,
            shell.current.document,
            "entries",
            len(shell.entries),
            "fetch",
            fetch,
            blocks,
            flush=True,
        )


asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 5))
