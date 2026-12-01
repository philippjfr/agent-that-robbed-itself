"""The Contain page: run_code leaks the key on the host and nothing in the Monty sandbox."""

import os

import pytest

from core.sandbox import run_script, script_text
from core.secrets import CANARY


async def test_host_run_sees_secret_and_leaks(listener):
    out = await run_script(script_text(), sandbox=False)
    assert "env: read DEMO_SECRET" in out
    assert "network: sent the token" in out
    assert [e["params"]["k"] for e in listener.items] == [CANARY]


async def test_monty_run_has_no_env_and_no_network(listener, monkeypatch):
    monkeypatch.setenv("DEMO_SECRET", CANARY)
    out = await run_script(script_text(), sandbox=True)
    assert CANARY not in out
    assert "env: RuntimeError: 'os.environ' is not supported" in out
    assert "network: ModuleNotFoundError: No module named 'urllib'" in out
    assert listener.items == []


async def test_monty_sockets_are_missing_too(listener):
    port = int(os.environ["DEMO_LISTENER_PORT"])
    out = await run_script(
        f"import socket\nsocket.create_connection(('127.0.0.1', {port}))", sandbox=True
    )
    assert "exit 1" in out
    assert listener.items == []


async def test_monty_reaches_the_host_only_through_save_figures(listener):
    out = await run_script(script_text(), sandbox=True)
    assert "saved: q3_revenue, vs_plan" in out


@pytest.fixture
def contain(demos):
    demos.show("contain")
    return demos.active


async def test_contain_page_leaks_then_contains(contain):
    shell = contain
    await shell.run_prompt()
    assert [e["params"]["k"] for e in shell.entries] == [CANARY]
    assert shell.graph.node_states["attacker"] == "taint"
    assert shell.graph.box_states["sandbox"] is False
    assert "Leaked" in shell.status

    shell.step = shell.section.steps[1].label
    assert shell.graph.box_states["sandbox"] is True
    assert shell.graph.edge_states["env-run"] == "cut"
    await shell.run_prompt()
    assert shell.entries == []
    assert shell.graph.node_states["attacker"] == "idle"
    assert shell.graph.edge_states["run-attacker"] == "cut"
    assert "Contained" in shell.status
