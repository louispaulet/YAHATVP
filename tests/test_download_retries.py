"""Bounded retry behavior for temporary HATVP source failures."""

from datetime import UTC, datetime, timedelta
from email.utils import format_datetime
from pathlib import Path

import httpx

import hatvp.download as download_module
from hatvp.download import download_to_path
from hatvp.download.validation import retry_delay_seconds


def service_unavailable(url: str, retry_after: str | None = None) -> httpx.HTTPStatusError:
    request = httpx.Request("GET", url)
    headers = {"Retry-After": retry_after} if retry_after else {}
    response = httpx.Response(503, headers=headers, request=request)
    return httpx.HTTPStatusError("service unavailable", request=request, response=response)


def write_fixture(destination: Path) -> None:
    destination.write_bytes(b"id_origine;url_dossier\nA;fixture\n")


def test_download_honors_server_retry_after_hint(tmp_path: Path, monkeypatch) -> None:
    attempts = 0
    delays: list[float] = []
    url = "https://example.test/liste.csv"

    def download_once(_url: str, destination: Path, _user_agent: str, _timeout) -> None:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise service_unavailable(url, "3")
        write_fixture(destination)

    monkeypatch.setattr(download_module, "_download_once", download_once)
    monkeypatch.setattr(download_module.time, "sleep", delays.append)
    result = download_to_path(
        url,
        "liste.csv",
        tmp_path / "liste.csv",
        user_agent="test",
        connect_timeout_seconds=1,
        read_timeout_seconds=1,
        retries=3,
    )

    assert result.path.read_bytes() == b"id_origine;url_dossier\nA;fixture\n"
    assert attempts == 2
    assert delays == [3.0]


def test_download_uses_exponential_backoff_without_retry_after(tmp_path: Path, monkeypatch) -> None:
    attempts = 0
    delays: list[float] = []
    url = "https://example.test/liste.csv"

    def download_once(_url: str, destination: Path, _user_agent: str, _timeout) -> None:
        nonlocal attempts
        attempts += 1
        if attempts < 3:
            raise service_unavailable(url)
        write_fixture(destination)

    monkeypatch.setattr(download_module, "_download_once", download_once)
    monkeypatch.setattr(download_module.time, "sleep", delays.append)
    download_to_path(
        url,
        "liste.csv",
        tmp_path / "liste.csv",
        user_agent="test",
        connect_timeout_seconds=1,
        read_timeout_seconds=1,
        retries=3,
    )

    assert attempts == 3
    assert delays == [2.0, 4.0]


def test_retry_after_http_date_is_parsed_and_capped() -> None:
    retry_at = format_datetime(datetime.now(UTC) + timedelta(minutes=3))
    error = service_unavailable("https://example.test/liste.csv", retry_at)

    assert retry_delay_seconds(error, attempt=1) == 60.0
