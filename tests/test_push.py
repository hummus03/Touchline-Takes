"""Tests for the app's push alerts (Firebase Cloud Messaging topics)."""
# pylint: disable=redefined-outer-name

import base64
import json
from datetime import datetime, timezone

import pytest
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa

from scripts import post_social
from touchline_takes.tools.push import (FCMClient, PushError, PushPoster, ServiceAccount,
                                        audience, signed_jwt, topic)


@pytest.fixture(scope="module")
def key():
    """A throwaway RSA key (stands in for the service account's)."""
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture
def account(key):
    """A service account built around the throwaway key."""
    pem = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                            serialization.NoEncryption()).decode()
    return ServiceAccount.from_json(json.dumps({
        "type": "service_account", "project_id": "touchline-takes",
        "client_email": "push@touchline-takes.iam.gserviceaccount.com", "private_key": pem}))


class Resp:  # pylint: disable=too-few-public-methods
    """A canned HTTP response."""

    def __init__(self, status=200, body=None):
        self.status_code = status
        self._body = body or {}
        self.text = json.dumps(self._body)

    def json(self):
        """The JSON body."""
        return self._body


class Session:  # pylint: disable=too-few-public-methods
    """Records POSTs; answers the token endpoint and the send endpoint."""

    def __init__(self, send_status=200):
        self.posts = []
        self.send_status = send_status

    def post(self, url, **kwargs):
        """Fake POST."""
        self.posts.append((url, kwargs))
        if "oauth2" in url:
            return Resp(body={"access_token": "tok", "expires_in": 3600})
        return Resp(self.send_status, {"name": "projects/touchline-takes/messages/1"})


def unb64(part):
    """Decode one base64url JWT segment."""
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))


def test_jwt_is_signed_with_the_service_account_key(account, key):
    """The assertion carries the right claims and verifies with the key."""
    token = signed_jwt(account, now=1_800_000_000)
    header, claims, signature = token.split(".")
    assert json.loads(unb64(header)) == {"alg": "RS256", "typ": "JWT"}
    body = json.loads(unb64(claims))
    assert body["iss"] == account.client_email and body["aud"] == account.token_uri
    assert body["scope"].endswith("firebase.messaging") and body["exp"] - body["iat"] == 3600
    key.public_key().verify(unb64(signature), f"{header}.{claims}".encode(),
                            padding.PKCS1v15(), hashes.SHA256())  # raises if wrong


def test_bad_key_files_are_reported():
    """A key file that isn't a service account gives a clear error."""
    with pytest.raises(PushError, match="service account"):
        ServiceAccount.from_json('{"project_id": "x"}')


def test_topics_match_the_app_and_cover_every_club():
    """Topic names use the site's club slugs; several clubs become one condition."""
    assert topic("Man City") == "club-man-city"
    assert topic("Atlético Madrid") == "club-atletico-madrid"
    assert audience(["Arsenal"]) == {"topic": "club-arsenal"}
    both = audience(["Arsenal", "Chelsea", "Arsenal"])
    assert both == {"condition": "'club-arsenal' in topics || 'club-chelsea' in topics"}
    many = audience([f"Club {i}" for i in range(8)])["condition"]
    assert many.count("in topics") == 5  # FCM's limit


def test_client_gets_a_token_then_sends(account):
    """One token request, then each send uses it."""
    session = Session()
    client = FCMClient(account, session=session)
    poster = PushPoster(client, "https://touchlinetakes.com")
    article = {"slug": "arsenal-v-chelsea-2026-11-30", "title": "Arsenal hold their nerve",
               "teams": ["Arsenal", "Chelsea"]}
    assert poster.post(article) == "projects/touchline-takes/messages/1"
    assert poster.post(article)
    token_calls = [p for p in session.posts if "oauth2" in p[0]]
    sends = [p for p in session.posts if "messages:send" in p[0]]
    assert len(token_calls) == 1 and len(sends) == 2
    url, kwargs = sends[0]
    assert "/projects/touchline-takes/" in url
    assert kwargs["headers"]["Authorization"] == "Bearer tok"
    message = kwargs["json"]["message"]
    assert message["condition"] == "'club-arsenal' in topics || 'club-chelsea' in topics"
    assert message["notification"] == {"title": "New take: Arsenal · Chelsea",
                                       "body": "Arsenal hold their nerve"}
    assert message["data"]["slug"] == article["slug"]
    assert message["data"]["url"].startswith("https://touchlinetakes.com/article/")


def test_articles_without_clubs_are_skipped_and_errors_raise(account):
    """No club, no alert; an FCM refusal raises so the run retries it next time."""
    poster = PushPoster(FCMClient(account, session=Session(send_status=403)), "https://x.test")
    assert poster.post({"slug": "a", "title": "A", "teams": []}) == "skipped: names no club"
    with pytest.raises(PushError, match="HTTP 403"):
        poster.post({"slug": "b", "title": "B", "teams": ["Arsenal"]})


def test_each_new_article_is_pushed_once(account, tmp_path):
    """Through post_social: the back catalogue is skipped, new articles go out once."""
    content = tmp_path / "content"
    content.mkdir()
    now = datetime(2026, 11, 30, 12, tzinfo=timezone.utc)

    def write(slug, published):
        (content / f"{slug}.json").write_text(json.dumps({
            "slug": slug, "title": slug.title(), "teams": ["Arsenal"],
            "published_at": published}), encoding="utf-8")

    write("old-one", "2026-11-20T08:00:00+00:00")
    state = tmp_path / "push_sent.json"
    session = Session()
    poster = PushPoster(FCMClient(account, session=session), "https://touchlinetakes.com")
    assert not post_social.run(content, state, poster, now=now)  # first run: seeds state
    write("new-one", "2026-11-30T07:30:00+00:00")
    assert post_social.run(content, state, poster, now=now) == {
        "new-one": "projects/touchline-takes/messages/1"}
    assert not post_social.run(content, state, poster, now=now)
    assert len([p for p in session.posts if "messages:send" in p[0]]) == 1


def test_push_is_off_without_the_secret(monkeypatch):
    """No FIREBASE_SERVICE_ACCOUNT: no poster, nothing sent."""
    monkeypatch.delenv("FIREBASE_SERVICE_ACCOUNT", raising=False)
    assert post_social.build_poster("push", "https://touchlinetakes.com") is None
