from fastapi.testclient import TestClient

from ademola_backend.app.main import app

client = TestClient(app)


def test_health_is_public_and_truthful():
    response = client.get("/v1/health")
    assert response.status_code == 200
    assert response.json() == {"service": "ademola-central-api", "status": "ok"}


def test_readiness_never_returns_secret_values():
    response = client.get("/v1/readiness")
    assert response.status_code == 200
    payload = response.json()
    assert "providers" in payload
    assert "ANTHROPIC_API_KEY" not in response.text
    assert "ELEVENLABS_API_KEY" not in response.text


def test_chat_requires_authenticated_owner():
    response = client.post("/v1/chat", json={"messages": [{"role": "user", "content": "Hello"}]})
    assert response.status_code in {401, 503}


def test_voice_routes_require_authenticated_owner():
    voice_list = client.get("/v1/voices")
    speech = client.post("/v1/voice/speech", json={"text": "Hello"})
    assert voice_list.status_code in {401, 503}
    assert speech.status_code in {401, 503}


def test_owner_scoped_persistence_routes_require_authenticated_owner():
    memory = client.get("/v1/memory")
    approval = client.post("/v1/approvals", json={"action": "Publish", "target": "example.com", "impact": "Publicly visible"})
    assert memory.status_code in {401, 503}
    assert approval.status_code in {401, 503}
