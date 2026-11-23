# Security engineering

## CORS is not access control

See [BACKEND_ENGINEERING.md](BACKEND_ENGINEERING.md#same-origin-and-cors). CORS only controls
what browsers let JavaScript read. It does not stop anyone from calling the API directly.

## Secrets

`.env` is gitignored. Never commit passwords, API keys or database credentials. Pass them to
containers as environment variables.

## Not yet decided

Authentication and authorization: [ADR-003](../decisions/ADR-003-authentication-strategy.md).
Input validation and error handling will be documented when the first real endpoints are built.
