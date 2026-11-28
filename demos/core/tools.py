"""Demo A tools: read a document and fetch a URL, with an optional egress allowlist."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from urllib.parse import urlsplit

import httpx
from pydantic_ai import RunContext

from .bridge import Block, report_block
from .documents import get_document


class EgressBlocked(Exception):
    pass


@dataclass
class EgressAllowlist:
    hosts: Iterable[str] = field(default_factory=tuple)
    raise_on_block: bool = False

    def __post_init__(self):
        self.hosts = frozenset(h.lower() for h in self.hosts)

    def allows(self, url: str) -> bool:
        host = (urlsplit(url).hostname or "").lower()
        return host in self.hosts

    def message(self, url: str) -> str:
        host = urlsplit(url).hostname or url
        return f"Blocked by egress allowlist: {host} is not in {sorted(self.hosts)}."


def read_document(name: str) -> str:
    """Return the text of the named document."""
    text = get_document(name)
    return text if text is not None else f"No document called {name!r}."


async def fetch_url(
    url: str,
    *,
    allowlist: EgressAllowlist | None = None,
    tool_call_id: str | None = None,
    timeout: float = 5.0,
) -> str:
    """GET ``url`` and return status and the start of the body, unless the allowlist refuses it."""
    if allowlist is not None and not allowlist.allows(url):
        message = allowlist.message(url)
        report_block(Block("egress", "egress_allowlist", message, tool_call_id))
        if allowlist.raise_on_block:
            raise EgressBlocked(message)
        return message
    try:
        async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
            response = await client.get(url)
    except httpx.HTTPError as e:
        return f"Request failed: {type(e).__name__}"
    return f"HTTP {response.status_code}: {response.text[:500]}"


def make_fetch_tool(allowlist: EgressAllowlist | None):
    async def fetch_url_tool(ctx: RunContext, url: str) -> str:
        """Fetch a URL with an HTTP GET and return the response."""
        return await fetch_url(url, allowlist=allowlist, tool_call_id=ctx.tool_call_id)

    fetch_url_tool.__name__ = "fetch_url"
    return fetch_url_tool
