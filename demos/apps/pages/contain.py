"""Contain: placeholder until the run_code tool and the sandbox runner land (plan task 5)."""

from __future__ import annotations

from apps.pages.base import Section


class Contain(Section):
    slug = "contain"
    name = "Contain"
    overline = "Mitigation 2: contain"
    title = "Run untrusted code in a sandbox"
    placeholder = """\
### No live demo yet

The agent gets a `run_code` tool and a downloaded script that reads its
environment and calls out. Without a sandbox the key leaves; inside a minimal
process sandbox (empty environment, temporary directory, no network) the loot
is empty.

Code: `demos/core/` in the talk repository.
"""
