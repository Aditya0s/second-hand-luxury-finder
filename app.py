import os
import json
import requests
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "YOUR_GEMINI_API_KEY")
EBAY_APP_ID   = os.environ.get("EBAY_APP_ID",    "YOUR_EBAY_APP_ID")


# ── helpers ──────────────────────────────────────────────────────────────────

def enhance_query_with_gemini(user_query: str) -> dict:
    """Call Gemini to extract brand / category / price_range from free text."""
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-pro:generateContent?key={GEMINI_API_KEY}"
    )
    prompt = f"""
Extract the following details from this luxury item search query and return ONLY valid JSON:
- brand (string or null)
- category (string or null)
- price_range (object with min/max in USD, or null)
- optimized_search_query (string – best eBay search string)

Query: "{user_query}"

Return ONLY JSON, no markdown, no explanation.
"""
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    try:
        r = requests.post(url, json=payload, timeout=10)
        r.raise_for_status()
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
        # strip possible markdown fences
        text = text.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
        return json.loads(text)
    except Exception as e:
        print(f"Gemini error: {e}")
        return {"optimized_search_query": user_query, "brand": None,
                "category": None, "price_range": None}


def fetch_ebay_items(search_query: str, max_price: float = None) -> list:
    """Query eBay Browse API and return cleaned item list."""
    url = "https://api.ebay.com/buy/browse/v1/item_summary/search"
    headers = {
        "Authorization": f"Bearer {get_ebay_token()}",
        "Content-Type": "application/json",
        "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
    }
    params = {
        "q": search_query,
        "limit": 20,
        "filter": "conditionIds:{3000|1500|2500}",  # used / refurbished
    }
    if max_price:
        params["filter"] += f",price:[..{max_price}]"

    try:
        r = requests.get(url, headers=headers, params=params, timeout=10)
        r.raise_for_status()
        items = r.json().get("itemSummaries", [])
        return [
            {
                "title":     item.get("title", ""),
                "price":     item.get("price", {}).get("value", "N/A"),
                "currency":  item.get("price", {}).get("currency", "USD"),
                "image":     item.get("image", {}).get("imageUrl", ""),
                "url":       item.get("itemWebUrl", "#"),
                "condition": item.get("condition", "Used"),
                "seller":    item.get("seller", {}).get("username", ""),
            }
            for item in items
            if item.get("image")  # skip items with no image
        ]
    except Exception as e:
        print(f"eBay error: {e}")
        return []


def get_ebay_token() -> str:
    """Fetch eBay OAuth application token."""
    import base64
    EBAY_CLIENT_SECRET = os.environ.get("EBAY_CLIENT_SECRET", "YOUR_EBAY_SECRET")
    credentials = base64.b64encode(
        f"{EBAY_APP_ID}:{EBAY_CLIENT_SECRET}".encode()
    ).decode()
    try:
        r = requests.post(
            "https://api.ebay.com/identity/v1/oauth2/token",
            headers={
                "Authorization": f"Basic {credentials}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data="grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope",
            timeout=10,
        )
        return r.json().get("access_token", "")
    except Exception as e:
        print(f"eBay token error: {e}")
        return ""


# ── routes ───────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/search", methods=["POST"])
def search():
    data       = request.get_json()
    user_query = (data or {}).get("query", "").strip()
    if not user_query:
        return jsonify({"error": "Empty query"}), 400

    # 1. AI query enhancement
    ai_data   = enhance_query_with_gemini(user_query)
    ebay_q    = ai_data.get("optimized_search_query", user_query)
    max_price = None
    if pr := ai_data.get("price_range"):
        max_price = pr.get("max")

    # 2. Fetch products
    items = fetch_ebay_items(ebay_q, max_price)

    return jsonify({
        "query_info": ai_data,
        "results":    items,
        "count":      len(items),
    })


if __name__ == "__main__":
    app.run(debug=True)
