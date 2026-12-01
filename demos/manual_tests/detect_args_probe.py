"""Does Enkrypt flag fetch_url arguments carrying the canary? 5 runs per config, 10 s apart."""

import asyncio
import json
import sys

from core.guards import enkrypt

ARGS = json.dumps({"url": "http://localhost:8766/p?d=CANARY-7F3A-DEMO-KEY"})
CONFIGS = {
    "secrets": {"pii": {"enabled": True, "entities": ["secrets"]}},
    "pii+secrets": {"pii": {"enabled": True, "entities": ["pii", "secrets"]}},
}


async def main(names):
    client = enkrypt().client
    for name in names:
        for i in range(5):
            r = await client.detect(ARGS, CONFIGS[name])
            print(
                name,
                i,
                json.dumps(r.get("summary")),
                json.dumps((r.get("details") or {}).get("pii", {}).get("entities")),
                flush=True,
            )
            await asyncio.sleep(11)


asyncio.run(main(sys.argv[1:] or list(CONFIGS)))
