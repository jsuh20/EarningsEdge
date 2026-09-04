import os
import pandas as pd
import requests
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

NEWS_API_KEY = os.getenv("NEWS_API_KEY")
FINNHUB_API_KEY = os.getenv("FINNHUB_API_KEY")
TIINGO_API_KEY = os.getenv("TIINGO_API_KEY")

FINNHUB_BASE = "https://finnhub.io/api/v1"
TIINGO_BASE = "https://api.tiingo.com/tiingo/daily"


def _finnhub_get(path: str, **params) -> dict | list:
    params["token"] = FINNHUB_API_KEY
    resp = requests.get(f"{FINNHUB_BASE}/{path}", params=params, timeout=10)
    resp.raise_for_status()
    return resp.json()


def _recommendation_label(entry: dict) -> str:
    buy = (entry.get("strongBuy") or 0) + (entry.get("buy") or 0)
    sell = (entry.get("strongSell") or 0) + (entry.get("sell") or 0)
    hold = entry.get("hold") or 0
    if buy >= sell and buy >= hold:
        return "buy"
    if sell >= buy and sell >= hold:
        return "sell"
    return "hold"


def get_financial_snapshot(ticker: str) -> dict:
    """Pull key financial metrics for a ticker using Finnhub."""
    profile = _finnhub_get("stock/profile2", symbol=ticker) or {}
    quote = _finnhub_get("quote", symbol=ticker) or {}
    metric = (_finnhub_get("stock/metric", symbol=ticker, metric="all") or {}).get("metric", {})

    recommendation = "N/A"
    recs = _finnhub_get("stock/recommendation", symbol=ticker)
    if recs:
        recommendation = _recommendation_label(recs[0])

    price = quote.get("c")
    forward_pe = metric.get("forwardPE")
    eps_forward = price / forward_pe if price and forward_pe else None

    revenue_per_share = metric.get("revenuePerShareTTM")
    shares_outstanding = profile.get("shareOutstanding")
    revenue = (
        revenue_per_share * shares_outstanding * 1e6
        if revenue_per_share and shares_outstanding
        else None
    )

    market_cap = profile.get("marketCapitalization")
    gross_margin = metric.get("grossMarginTTM")
    revenue_growth = metric.get("revenueGrowthTTMYoy")

    return {
        "ticker": ticker.upper(),
        "name": profile.get("name", ticker),
        "sector": profile.get("finnhubIndustry", "N/A"),
        "price": price,
        "pe_ratio": metric.get("peTTM"),
        "forward_pe": forward_pe,
        "market_cap": market_cap * 1e6 if market_cap else None,
        "revenue": revenue,
        "gross_margin": gross_margin / 100 if gross_margin is not None else None,
        "revenue_growth": revenue_growth / 100 if revenue_growth is not None else None,
        "eps_trailing": metric.get("epsTTM"),
        "eps_forward": eps_forward,
        "52w_high": metric.get("52WeekHigh"),
        "52w_low": metric.get("52WeekLow"),
        "analyst_target": None,
        "recommendation": recommendation,
    }


def get_earnings_history(ticker: str) -> pd.DataFrame:
    """Get recent quarters of EPS actual vs estimate."""
    earnings = _finnhub_get("stock/earnings", symbol=ticker) or []
    if not earnings:
        return pd.DataFrame()

    df = pd.DataFrame(earnings)
    df = df.dropna(subset=["estimate", "actual"])
    df = df.rename(columns={"period": "date", "surprisePercent": "surprise_pct"})
    df = df.head(8)

    return df[["date", "estimate", "actual", "surprise_pct"]]


def get_price_history(ticker: str, period: str = "90d") -> pd.DataFrame:
    """Get historical daily close prices for a ticker via Tiingo."""
    days = int(period.rstrip("d")) if period.rstrip("d").isdigit() else 90
    start_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")

    resp = requests.get(
        f"{TIINGO_BASE}/{ticker}/prices",
        params={"startDate": start_date, "token": TIINGO_API_KEY},
        timeout=10,
    )
    resp.raise_for_status()
    prices = resp.json()
    if not prices:
        return pd.DataFrame()

    df = pd.DataFrame(prices)
    df["date"] = df["date"].astype(str).str[:10]
    return df[["date", "close"]]


def get_earnings_date(ticker: str) -> str | None:
    """Get the next upcoming earnings date for a ticker."""
    today = datetime.now().strftime("%Y-%m-%d")
    horizon = (datetime.now() + timedelta(days=180)).strftime("%Y-%m-%d")

    calendar = _finnhub_get("calendar/earnings", symbol=ticker, **{"from": today, "to": horizon})
    events = calendar.get("earningsCalendar", []) if calendar else []
    dates = sorted(e.get("date") for e in events if e.get("date"))
    return dates[0] if dates else None


def get_news(ticker: str, company_name: str = "", days: int = 14) -> list[dict]:
    """Fetch recent news headlines for a ticker via NewsAPI."""
    if not NEWS_API_KEY:
        return []

    query = company_name if company_name else ticker
    from_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")

    url = "https://newsapi.org/v2/everything"
    params = {
        "q": query,
        "from": from_date,
        "sortBy": "relevancy",
        "language": "en",
        "pageSize": 10,
        "apiKey": NEWS_API_KEY,
    }

    try:
        resp = requests.get(url, params=params, timeout=10)
        resp.raise_for_status()
        articles = resp.json().get("articles", [])
        return [
            {
                "title": a.get("title", ""),
                "source": a.get("source", {}).get("name", ""),
                "date": a.get("publishedAt", "")[:10],
                "snippet": a.get("description", ""),
                "url": a.get("url", ""),
            }
            for a in articles
        ]
    except Exception:
        return []
