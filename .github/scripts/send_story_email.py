#!/usr/bin/env python3
"""Send one new story announcement through one email service.

Called by .github/workflows/story-email.yml once per service per story, so a
failure in one service never blocks the other. Prints exactly one result line:

    BUTTONDOWN: SENT id=<id>
    BUTTONDOWN: FAILED <api error text>
    MAILERLITE: SENT campaign=<id>
    MAILERLITE: FAILED <api error text>

Exits 1 on failure, 0 on success. API keys come from the environment and are
never printed.

Extraction rule (also stated in the workflow):
  Title: the story page's <h1 class="headline"> text. Fallback: the <title>
    text with the trailing Atlas Gate Publishing suffix removed.
  Short text: the homepage card for this story in index.html. The card is the
    <article class="card"> block whose <h3> link points at the story file.
    The short text is the plain paragraphs after that heading, skipping the
    kicker, the Published date line, the photo credit line, and the Read the
    full story button paragraph. Capped at about 700 characters.
  Fallback short text: the story page's first paragraph longer than 120
    characters (the lede, after the kicker and byline lines).
"""

import argparse
import html
import json
import os
import re
import sys
import urllib.error
import urllib.request

SITE = "https://www.atlasgatepublishing.com"
FROM_NAME = "Atlas Gate Publishing"
# Sender address on the authenticated atlasgatepublishing.com domain.
# Campaigns cannot send from the Gmail address. If a service rejects this
# address at test time because it is not a verified sender identity in the
# account, fix the identity in that account and update this one line.
FROM_ADDRESS = "atlasgatepublishing@atlasgatepublishing.com"
MAILERLITE_GROUP_NAME = "Newsletter Subscribers"
MAX_SHORT_CHARS = 700


def clean_text(fragment):
    text = re.sub(r"<[^>]+>", " ", fragment)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def cap(text):
    if len(text) <= MAX_SHORT_CHARS:
        return text
    cut = text[:MAX_SHORT_CHARS].rsplit(" ", 1)[0]
    return cut + "..."


def extract_title(story_html):
    m = re.search(r'<h1[^>]*class="headline"[^>]*>(.*?)</h1>', story_html, re.S)
    if m:
        return clean_text(m.group(1))
    m = re.search(r"<title>(.*?)</title>", story_html, re.S)
    if m:
        title = clean_text(m.group(1))
        title = re.sub(r"\s*[:|]\s*Atlas Gate Publishing\s*$", "", title)
        return title
    return "New story from Atlas Gate Publishing"


def extract_card_text(index_html, story_file):
    blocks = re.findall(r'<article class="card">(.*?)</article>', index_html, re.S)
    for block in blocks:
        if f'href="{story_file}"' not in block:
            continue
        h3 = re.search(r"</h3>", block)
        rest = block[h3.end():] if h3 else block
        parts = []
        for attrs, inner in re.findall(r"<p([^>]*)>(.*?)</p>", rest, re.S):
            if "btn" in inner:
                continue
            if ".72rem" in attrs:
                continue
            text = clean_text(inner)
            if not text or text.startswith("Published "):
                continue
            parts.append(text)
        if parts:
            return cap(" ".join(parts))
    return None


def extract_fallback_text(story_html):
    m = re.search(r"<article[^>]*>(.*?)</article>", story_html, re.S)
    body = m.group(1) if m else story_html
    for inner in re.findall(r"<p[^>]*>(.*?)</p>", body, re.S):
        text = clean_text(inner)
        if len(text) > 120:
            return cap(text)
    return "A new story has published at Atlas Gate Publishing."


def api_call(method, url, key, auth_style, payload=None, extra_headers=None):
    data = None
    headers = {"Accept": "application/json"}
    if auth_style == "token":
        headers["Authorization"] = f"Token {key}"
    else:
        headers["Authorization"] = f"Bearer {key}"
    if extra_headers:
        headers.update(extra_headers)
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw = response.read().decode(errors="replace")
            return response.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")[:500]
        raise RuntimeError(f"HTTP {e.code} from {url}: {body}")


def send_buttondown(key, title, short_text, story_url):
    body = (
        f"{short_text}\n\n"
        f"Read the full story: {story_url}\n\n"
        f"Atlas Gate Publishing"
    )
    payload = {"subject": title, "body": body, "status": "about_to_send"}
    status, result = api_call(
        "POST",
        "https://api.buttondown.com/v1/emails",
        key,
        "token",
        payload,
        extra_headers={"X-Buttondown-Live-Dangerously": "true"},
    )
    return result.get("id", "unknown")


def send_mailerlite(key, title, short_text, story_url):
    base = "https://connect.mailerlite.com/api"
    _, groups = api_call("GET", f"{base}/groups?limit=100", key, "bearer")
    group_id = None
    for group in groups.get("data", []):
        if group.get("name") == MAILERLITE_GROUP_NAME:
            group_id = group.get("id")
            break
    if group_id is None:
        raise RuntimeError(f"group named {MAILERLITE_GROUP_NAME} not found")
    safe_short = html.escape(short_text)
    safe_url = html.escape(story_url)
    content = (
        "<html><body>"
        f"<p>{safe_short}</p>"
        f'<p><a href="{safe_url}">Read the full story</a></p>'
        "<p>Atlas Gate Publishing</p>"
        "</body></html>"
    )
    payload = {
        "name": title,
        "type": "regular",
        "groups": [group_id],
        "emails": [
            {
                "subject": title,
                "from_name": FROM_NAME,
                "from": FROM_ADDRESS,
                "content": content,
            }
        ],
    }
    _, campaign = api_call("POST", f"{base}/campaigns", key, "bearer", payload)
    campaign_id = campaign.get("data", {}).get("id")
    if campaign_id is None:
        raise RuntimeError(f"campaign create returned no id: {str(campaign)[:300]}")
    api_call(
        "POST",
        f"{base}/campaigns/{campaign_id}/schedule",
        key,
        "bearer",
        {"delivery": "instant"},
    )
    return campaign_id


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--service", choices=["buttondown", "mailerlite"], required=True)
    parser.add_argument("--story", required=True, help="story page filename")
    args = parser.parse_args()
    label = args.service.upper()

    with open(args.story, encoding="utf-8") as f:
        story_html = f.read()
    title = extract_title(story_html)
    short_text = None
    if os.path.exists("index.html"):
        with open("index.html", encoding="utf-8") as f:
            short_text = extract_card_text(f.read(), args.story)
    if not short_text:
        short_text = extract_fallback_text(story_html)
    story_url = f"{SITE}/{args.story}"

    try:
        if args.service == "buttondown":
            key = os.environ["BUTTONDOWN_API_KEY"]
            email_id = send_buttondown(key, title, short_text, story_url)
            print(f"BUTTONDOWN: SENT id={email_id} story={args.story}")
        else:
            key = os.environ["MAILERLITE_API_KEY"]
            campaign_id = send_mailerlite(key, title, short_text, story_url)
            print(f"MAILERLITE: SENT campaign={campaign_id} story={args.story}")
    except KeyError as e:
        print(f"{label}: FAILED missing secret {e}")
        return 1
    except Exception as e:
        print(f"{label}: FAILED {e}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
