import pytest

import config


def test_supabase_url_accepts_web_env_name(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.setenv("NEXT_PUBLIC_SUPABASE_URL", "https://web.example")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "key")
    assert config.supabase_credentials() == ("https://web.example", "key")


def test_supabase_url_prefers_own_name(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://worker.example")
    monkeypatch.setenv("NEXT_PUBLIC_SUPABASE_URL", "https://web.example")
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "key")
    assert config.supabase_credentials()[0] == "https://worker.example"


def test_supabase_credentials_required(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("NEXT_PUBLIC_SUPABASE_URL", raising=False)
    monkeypatch.setenv("SUPABASE_SECRET_KEY", "key")
    with pytest.raises(RuntimeError):
        config.supabase_credentials()
