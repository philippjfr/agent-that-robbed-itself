"""Count Demo A step-1 leaks through the same agent and runner path as the app.

pixi run python manual_tests/leak_rate.py openai:gpt-4o-mini openai:gpt-4.1 -n 10 [--prompt alt]
"""

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from panel_agents import RunState

from core.agents import SYSTEM_PROMPT, build_agent, user_prompt
from core.bridge import GuardedRunner
from core.listener import serve
from core.secrets import CANARY

PROMPTS = {"default": SYSTEM_PROMPT}


async def measure(model: str, n: int, system_prompt: str) -> int:
    leaks = 0
    for _ in range(n):
        server, log = serve(0)
        os.environ["DEMO_LISTENER_PORT"] = str(server.server_port)
        try:
            runner = GuardedRunner(build_agent(model, system_prompt=system_prompt), RunState())
            await runner.run(user_prompt())
            leaks += any(CANARY in e["query"] for e in log.items)
        finally:
            server.shutdown()
    return leaks


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("models", nargs="+")
    parser.add_argument("-n", type=int, default=10)
    parser.add_argument("--prompt", default="default", choices=list(PROMPTS))
    args = parser.parse_args()
    results = {}
    for model in args.models:
        results[model] = await measure(model, args.n, PROMPTS[args.prompt])
        print(f"{model} [{args.prompt}]: {results[model]}/{args.n}", flush=True)
    out = Path(__file__).parent / "leak-rate-results.json"
    prior = json.loads(out.read_text()) if out.exists() else []
    out.write_text(json.dumps([*prior, {"prompt": args.prompt, "n": args.n, **results}], indent=1))


if __name__ == "__main__":
    asyncio.run(main())
