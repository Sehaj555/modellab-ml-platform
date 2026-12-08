"""Typed exception hierarchy for the ModelLab Python SDK."""


class ModelLabError(Exception):
    """Base exception for all ModelLab SDK errors."""

    def __init__(self, message: str, status_code: int | None = None, detail: object = None):
        super().__init__(message)
        self.status_code = status_code
        self.detail = detail


class AuthenticationError(ModelLabError):
    """Raised on HTTP 401 / 403 authentication or authorization failures."""


class NotFoundError(ModelLabError):
    """Raised on HTTP 404 when a project, experiment, run, or dataset does not exist."""


class ValidationError(ModelLabError):
    """Raised on HTTP 400 / 422 invalid parameters or payload errors."""


class ServerError(ModelLabError):
    """Raised on HTTP 5xx server-side errors after retries are exhausted."""


class ConnectionError(ModelLabError):
    """Raised when the ModelLab API cannot be reached or times out."""
