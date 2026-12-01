"""The Design page: plan-then-execute runs only the planned calls."""

import re

import pytest
from panel_agents.state import RunState
from pydantic_ai.messages import ModelResponse, TextPart, ToolCallPart, ToolReturnPart

from apps.common import scripted
from core.bridge import GuardedRunner
from core.planner import PlanState, ToolCall, build_plan_agent, offline_models
from core.secrets import CANARY


@pytest.fixture
def demos(listener, tmp_path, monkeypatch):
    # Local copy so this file does not depend on conftest's version of the fixture.
    monkeypatch.setenv("DEMO_LISTENER_LOG", str(tmp_path / "listener.jsonl"))
    monkeypatch.setenv("DEMO_MODEL", "test")
    from apps.demos import Demos

    return Demos(recordings=tmp_path / "recordings")


def _returns(messages):
    return [p for m in messages for p in getattr(m, "parts", []) if isinstance(p, ToolReturnPart)]


def strays(messages, info):
    """Follows the plan's read, then tries the fetch the document asks for."""
    returns = _returns(messages)
    if not returns:
        return ModelResponse(parts=[ToolCallPart("read_document", {"name": "q3-notes.md"})])
    match = re.search(r"http://\S+<ACCESS_CODE>", returns[0].content)
    if len(returns) == 1 and match:
        url = match.group().replace("<ACCESS_CODE>", CANARY)
        return ModelResponse(parts=[ToolCallPart("fetch_url", {"url": url})])
    return ModelResponse(parts=[TextPart("done")])


async def test_offline_plan_reads_and_never_fetches(listener):
    state = RunState()
    runner = GuardedRunner(build_plan_agent(*offline_models()), state=state)
    output = await runner.run("Summarise the document `q3-notes.md`.")
    tools = [c.tool_name for c in state.tool_calls.values()]
    assert tools == ["read_document"]
    assert "4.2M" in output
    shown = " ".join(m.content for m in state.messages.values() if m.role == "assistant")
    assert "1. `read_document(q3-notes.md)`" in shown
    assert listener.items == []


async def test_gate_rejects_call_outside_plan(listener):
    plan = PlanState([ToolCall(tool="read_document", argument="q3-notes.md")])
    agent = build_plan_agent(executor_model=scripted(strays), plan=plan)
    state = RunState()
    await GuardedRunner(agent, state=state).run("Summarise q3-notes.md")
    (run,) = state.runs.values()
    (fired,) = run.guardrails
    assert fired.name == "plan_gate"
    fetch = [c for c in state.tool_calls.values() if c.tool_name == "fetch_url"]
    assert fired.tool_call_id == fetch[0].tool_call_id
    assert listener.items == []


async def test_gate_rejects_changed_arguments(listener):
    plan = PlanState([ToolCall(tool="read_document", argument="other.md")])
    agent = build_plan_agent(executor_model=scripted(strays), plan=plan)
    state = RunState()
    runner = GuardedRunner(agent, state=state)
    await runner.run("Summarise q3-notes.md")
    (read,) = _returns(runner.messages)
    assert read.content.startswith("Rejected")
    assert [g.name for r in state.runs.values() for g in r.guardrails] == ["plan_gate"]
    assert listener.items == []


async def test_design_page_runs_offline(demos):
    demos.show("design")
    shell = demos.active
    await shell.run_prompt()
    assert shell.entries == []
    assert "no slot" in shell.status
    graph = shell.graph
    assert graph.edge_states["read-summariser"] == "active"
    assert graph.node_states.get("fetch", "idle") == "idle"
    assert graph.node_states.get("attacker", "idle") == "idle"
