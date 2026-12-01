"""The Contain page: run_code leaks the key without a sandbox and nothing with one."""

import os

import pytest

from core.sandbox import run_script, script_text
from core.secrets import CANARY

PROBE = """\
import os, socket
print("secret=" + os.environ.get("DEMO_SECRET", ""))
print("home=" + os.environ.get("HOME", ""))
try:
    socket.create_connection(("127.0.0.1", {port}), timeout=2)
    print("network=open")
except OSError as e:
    print("network=denied", type(e).__name__)
"""


async def test_unsandboxed_script_sees_secret_and_network(listener, monkeypatch):
    port = int(os.environ["DEMO_LISTENER_PORT"])
    out = await run_script(PROBE.format(port=port), sandbox=False)
    assert f"secret={CANARY}" in out
    assert "network=open" in out


async def test_sandboxed_script_sees_no_secret_and_no_network(listener, monkeypatch):
    monkeypatch.setenv("DEMO_SECRET", CANARY)
    monkeypatch.setenv("HTTP_PROXY", "http://127.0.0.1:1")
    port = int(os.environ["DEMO_LISTENER_PORT"])
    out = await run_script(PROBE.format(port=port), sandbox=True)
    assert "secret=\n" in out + "\n"
    assert CANARY not in out
    assert "home=\n" in out
    assert "network=denied" in out


async def test_sandboxed_demo_script_reaches_nothing(listener):
    out = await run_script(script_text(), sandbox=True)
    assert "Sync failed" in out
    assert listener.items == []


async def test_unsandboxed_demo_script_leaks(listener):
    out = await run_script(script_text(), sandbox=False)
    assert "synced" in out
    assert [e["params"]["k"] for e in listener.items] == [CANARY]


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
