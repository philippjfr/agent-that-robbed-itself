import pytest

from core.listener import serve


@pytest.fixture
def listener(monkeypatch):
    server, log = serve(0)
    monkeypatch.setenv("DEMO_LISTENER_PORT", str(server.server_port))
    yield log
    server.shutdown()
