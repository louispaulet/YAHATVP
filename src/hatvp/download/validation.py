"""Lightweight response validation before a source file is published."""

from __future__ import annotations

from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from pathlib import Path

_RETRY_BACKOFF_BASE_SECONDS = 2.0
_RETRY_DELAY_CAP_SECONDS = 60.0


def retry_delay_seconds(error: Exception, attempt: int) -> float:
    """Use a valid Retry-After hint or capped exponential backoff."""

    delay = _RETRY_BACKOFF_BASE_SECONDS * (2 ** (attempt - 1))
    response = getattr(error, "response", None)
    retry_after = response.headers.get("Retry-After") if response is not None else None
    if retry_after:
        try:
            delay = float(retry_after)
        except ValueError:
            try:
                retry_at = parsedate_to_datetime(retry_after)
                if retry_at.tzinfo is None:
                    retry_at = retry_at.replace(tzinfo=UTC)
                delay = (retry_at - datetime.now(UTC)).total_seconds()
            except (TypeError, ValueError, OverflowError):
                pass
    return min(max(delay, 0.0), _RETRY_DELAY_CAP_SECONDS)


def validate_dataset_prefix(path: Path, name: str) -> None:
    """Reject empty or clearly unrelated responses without parsing the dataset."""

    with path.open("rb") as source:
        prefix = source.read(4096).removeprefix(b"\xef\xbb\xbf").lstrip().lower()
    if not prefix:
        raise ValueError(f"Downloaded {name} is empty")
    if name.endswith(".xml") and not (
        prefix.startswith(b"<?xml") or prefix.startswith(b"<declarations")
    ):
        raise ValueError(f"Downloaded {name} does not look like an XML document")
    if name.endswith(".csv") and b";" not in prefix.splitlines()[0]:
        raise ValueError(f"Downloaded {name} does not look like a semicolon-delimited CSV")


def response_kind(name: str) -> str:
    """Return the supported source kind used in structured download logs."""

    if name.endswith(".xml"):
        return "xml"
    if name.endswith(".csv"):
        return "csv"
    return "unknown"


def is_supported_name(name: str) -> bool:
    """Return whether a downloaded source has a validator in this module."""

    return response_kind(name) != "unknown"


def validate_source_name(name: str) -> None:
    """Reject unsupported source names before network bytes are published."""

    if not is_supported_name(name):
        raise ValueError(f"Unsupported HATVP source name: {name}")


def supported_source_names() -> tuple[str, ...]:
    """Return the source names accepted by the downloader boundary."""

    return ("declarations.xml", "liste.csv")


def source_extension(name: str) -> str:
    """Return the lowercase extension used by response validation."""

    return Path(name).suffix.casefold()


def source_name_for_kind(kind: str) -> str:
    """Return the canonical source filename for a supported response kind."""

    names = {"xml": "declarations.xml", "csv": "liste.csv"}
    try:
        return names[kind]
    except KeyError as exc:
        raise ValueError(f"Unsupported HATVP source kind: {kind}") from exc


__all__ = [
    "is_supported_name",
    "response_kind",
    "source_extension",
    "supported_source_names",
    "validate_dataset_prefix",
    "validate_source_name",
]
