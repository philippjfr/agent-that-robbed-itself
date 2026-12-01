"""Design: placeholder until the planner and executor land (plan task 6)."""

from __future__ import annotations

from apps.pages.base import Section


class Design(Section):
    slug = "design"
    name = "Design"
    overline = "Mitigation 3: design"
    title = "Plan, then execute"
    placeholder = """\
### No live demo yet

A planner with structured output fixes the list of tool calls from the user's
request alone, and the executor runs only that list. The injected call has no
slot to run in.

Code: `demos/core/` in the talk repository.
"""
