"""Verify Auth0 access tokens so the Streamable HTTP server can act as an OAuth resource server."""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass
import os
from urllib.parse import urlsplit

import jwt
from mcp.server.auth.provider import AccessToken


@dataclass(frozen=True)
class AuthConfig:
    """Where tokens come from (the Auth0 issuer) and who they must be issued for (this server's URL)."""

    issuer: str
    resource_url: str
    required_scopes: list[str]

    @property
    def jwks_url(self) -> str:
        return f"{self.issuer}.well-known/jwks.json"


def auth_config_from_env() -> AuthConfig | None:
    """Read AUTH0_DOMAIN, MCP_RESOURCE_URL and REQUIRED_SCOPES. Without AUTH0_DOMAIN, auth stays off."""
    domain = os.environ.get("AUTH0_DOMAIN", "").strip()
    resource_url = os.environ.get("MCP_RESOURCE_URL", "").strip()
    if not domain and not resource_url:
        return None
    if not domain or not resource_url:
        raise SystemExit("Set both AUTH0_DOMAIN and MCP_RESOURCE_URL to turn on auth, or neither to leave it off.")
    if any(char in domain for char in ":/"):
        raise SystemExit(f"AUTH0_DOMAIN must be a bare hostname such as tenant.us.auth0.com, got {domain!r}.")
    check_canonical(resource_url)
    scopes = os.environ.get("REQUIRED_SCOPES", "").replace(",", " ").split()
    return AuthConfig(f"https://{domain}/", resource_url, scopes)


def check_canonical(url: str) -> None:
    """Hosts compare the resource URL exactly, so require https, a lowercase host, and no port, slash or fragment."""
    parts = urlsplit(url)
    if (
        url != url.strip()
        or parts.scheme != "https"
        or not parts.hostname
        or parts.netloc != parts.netloc.lower()
        or parts.port is not None
        or parts.path.endswith("/")
        or parts.query
        or parts.fragment
    ):
        raise SystemExit(
            f"MCP_RESOURCE_URL must be the canonical MCP URL, such as https://example.ngrok-free.dev/mcp, got {url!r}."
        )


class Auth0TokenVerifier:
    """Accept RS256 JWTs from the Auth0 issuer whose audience includes this server's URL."""

    def __init__(self, config: AuthConfig, key_for: Callable[[str], object] | None = None) -> None:
        self._config = config
        # Fetch signing keys from Auth0's JWKS, cached by PyJWT. Tests pass their own key.
        self.key_for = key_for or jwt.PyJWKClient(config.jwks_url).get_signing_key_from_jwt

    async def verify_token(self, token: str) -> AccessToken | None:
        try:
            key = await asyncio.to_thread(self.key_for, token)
            claims = jwt.decode(
                token,
                getattr(key, "key", key),
                algorithms=["RS256"],
                audience=self._config.resource_url,
                issuer=self._config.issuer,
                options={"require": ["exp", "iss", "aud"]},
            )
        except (jwt.PyJWTError, ValueError):
            return None
        return AccessToken(
            token=token,
            client_id=str(claims.get("azp") or claims.get("client_id") or ""),
            scopes=token_scopes(claims),
            expires_at=claims["exp"],
            resource=self._config.resource_url,
            subject=claims.get("sub"),
            claims=claims,
        )


def token_scopes(claims: dict) -> list[str]:
    """Collect scopes from the standard scope claim and Auth0's RBAC permissions claim."""
    scopes = str(claims.get("scope", "")).split()
    permissions = claims.get("permissions", [])
    return sorted(set(scopes) | set(permissions if isinstance(permissions, list) else []))
