"""Live Contain runs on gpt-4.1-mini, one per step; keeps the recordings and prints the outcome."""

import asyncio
import os

os.environ.setdefault("DEMO_LISTENER_PORT", "8792")
from apps.common import ensure_listener
from apps.demos import Demos


async def main():
    ensure_listener()
    app = Demos()
    app.show("contain")
    shell = app.active
    for step in shell.section.steps:
        shell.step = step.label
        shell.reset()
        await shell.run_prompt()
        runs = [c.result for c in shell.state.tool_calls.values() if c.tool_name == "run_code"]
        print(step.label, "| entries", [e.get("query") for e in shell.entries], "| run_code", runs)
        print("  status:", shell.status)
    app.shells["contain"].runner.close()


asyncio.run(main())
