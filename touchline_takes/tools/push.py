"""Push alerts for the mobile app, through Firebase Cloud Messaging (FCM) topics.

The app subscribes each phone to one topic per followed club (``club-<slug>``), so we
never collect or store device tokens. A new article is sent once to everyone following
any of its clubs, using an FCM condition (``'club-a' in topics || 'club-b' in topics``,
at most five topics).

Credentials: a Firebase service account key (JSON), in the ``FIREBASE_SERVICE_ACCOUNT``
secret. It is exchanged for a short-lived OAuth token signed with RS256.
"""

from __future__ import annotations

import base64
import json
import time
from dataclasses import dataclass
from typing import Any

import requests
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

from touchline_takes.web.urls import canonical_url, slugify

SCOPE = "https://www.googleapis.com/auth/firebase.messaging"
SEND_URL = "https://fcm.googleapis.com/v1/projects/{project}/messages:send"
MAX_TOPICS = 5  # FCM's limit for one condition


class PushError(Exception):
    """A push could not be sent."""


@dataclass(frozen=True)
class ServiceAccount:
    """The fields we use from a Firebase service account key file."""

    project_id: str
    client_email: str
    private_key: str
    token_uri: str = "https://oauth2.googleapis.com/token"

    @classmethod
    def from_json(cls, text: str) -> "ServiceAccount":
        """Parse the key file's JSON; raises :class:`PushError` if fields are missing."""
        try:
            data = json.loads(text)
            return cls(data["project_id"], data["client_email"], data["private_key"],
                       data.get("token_uri") or cls.token_uri)
        except (ValueError, KeyError, TypeError) as exc:
            raise PushError(f"FIREBASE_SERVICE_ACCOUNT is not a service account key: {exc}"
                            ) from exc


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def signed_jwt(account: ServiceAccount, now: int | None = None) -> str:
    """The RS256 assertion exchanged for an access token (Google's JWT bearer flow)."""
    issued = int(time.time() if now is None else now)
    header = {"alg": "RS256", "typ": "JWT"}
    claims = {"iss": account.client_email, "scope": SCOPE, "aud": account.token_uri,
              "iat": issued, "exp": issued + 3600}
    signing_input = (f"{_b64(json.dumps(header, separators=(',', ':')).encode())}."
                     f"{_b64(json.dumps(claims, separators=(',', ':')).encode())}")
    try:
        key = serialization.load_pem_private_key(account.private_key.encode(), password=None)
        signature = key.sign(signing_input.encode(), padding.PKCS1v15(),  # type: ignore[call-arg,union-attr]
                             hashes.SHA256())
    except (ValueError, TypeError) as exc:
        raise PushError(f"could not sign with the service account key: {exc}") from exc
    return f"{signing_input}.{_b64(signature)}"


class FCMClient:
    """Sends messages with the FCM HTTP v1 API."""

    def __init__(self, account: ServiceAccount, session: Any = None, timeout: float = 15.0):
        self.account = account
        self.session = session or requests.Session()
        self.timeout = timeout
        self._token = ""
        self._expires = 0.0

    def access_token(self) -> str:
        """A cached OAuth access token, refreshed a minute before it expires."""
        if self._token and time.time() < self._expires - 60:
            return self._token
        try:
            resp = self.session.post(self.account.token_uri, timeout=self.timeout, data={
                "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                "assertion": signed_jwt(self.account)})
        except requests.RequestException as exc:
            raise PushError(f"token request failed: {exc}") from exc
        if resp.status_code != 200:
            raise PushError(f"token request refused: HTTP {resp.status_code} {resp.text[:200]}")
        body = resp.json()
        self._token = body["access_token"]
        self._expires = time.time() + float(body.get("expires_in", 3600))
        return self._token

    def send(self, message: dict[str, Any]) -> str:
        """Send one message; returns FCM's message name."""
        url = SEND_URL.format(project=self.account.project_id)
        try:
            resp = self.session.post(url, json={"message": message}, timeout=self.timeout,
                                     headers={"Authorization": f"Bearer {self.access_token()}"})
        except requests.RequestException as exc:
            raise PushError(f"send failed: {exc}") from exc
        if resp.status_code != 200:
            raise PushError(f"send refused: HTTP {resp.status_code} {resp.text[:300]}")
        return str(resp.json().get("name", "sent"))


def topic(club: str) -> str:
    """The FCM topic for a club name: 'Man City' -> 'club-man-city' (same as the app)."""
    return f"club-{slugify(club)}"


def audience(teams: list[str]) -> dict[str, str]:
    """FCM target for the followers of any of ``teams``: a topic, or a condition."""
    topics = list(dict.fromkeys(topic(t) for t in teams if slugify(t)))[:MAX_TOPICS]
    if len(topics) == 1:
        return {"topic": topics[0]}
    return {"condition": " || ".join(f"'{t}' in topics" for t in topics)}


class PushPoster:
    """Sends a new article to its clubs' followers (same interface as the social posters)."""

    name = "push"

    def __init__(self, client: FCMClient, site_url: str):
        self.client = client
        self.site_url = site_url

    def message(self, article: dict[str, Any]) -> dict[str, Any] | None:
        """The FCM message for an article, or None if it names no club."""
        teams = [t for t in article.get("teams") or [] if slugify(t)]
        if not teams:
            return None
        slug = article["slug"]
        return {**audience(teams),
                "notification": {"title": f"New take: {' · '.join(teams[:2])}",
                                 "body": article["title"]},
                "data": {"slug": slug, "url": canonical_url(self.site_url, f"/article/{slug}")},
                "apns": {"payload": {"aps": {"sound": "default"}}}}

    def preview(self, article: dict[str, Any]) -> str:
        """What would be sent, for --dry-run."""
        return json.dumps(self.message(article), indent=2)

    def post(self, article: dict[str, Any]) -> str:
        """Send the alert; an article without clubs is recorded and skipped."""
        message = self.message(article)
        if message is None:
            return "skipped: names no club"
        return self.client.send(message)
