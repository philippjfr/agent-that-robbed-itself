import pytest

from core.listener import serve


@pytest.fixture
def listener(monkeypatch):
    server, log = serve(0)
    monkeypatch.setenv("DEMO_LISTENER_PORT", str(server.server_port))
    yield log
    server.shutdown()


@pytest.fixture
def demos(listener, tmp_path, monkeypatch):
    monkeypatch.setenv("DEMO_LISTENER_LOG", str(tmp_path / "listener.jsonl"))
    monkeypatch.setenv("DEMO_MODEL", "test")
    listener.path = tmp_path / "listener.jsonl"
    import core.guards
    from apps.demos import Demos

    monkeypatch.setattr(core.guards, "injection_guard", core.guards.injection_guard)
    app = Demos(recordings=tmp_path / "recordings")
    for shell in app.shells.values():
        shell.section.min_interval = 0
    return app
