import os
import yfinance as yf
import pandas as pd
import requests
from datetime import datetime, timedelta
from dotenv import load_dotenv

load_dotenv()

NEWS_API_KEY = os.getenv("NEWS_API_KEY")


def get_financial_snapshot(ticker: str) -> dict:
    """Pull key financial metrics for a ticker using yfinance."""
    stock = yf.Ticker(ticker)
    info = stock.info

    snapshot = {
        "ticker": ticker.upper(),
        "name": info.get("longName", ticker),
        "sector": info.get("sector", "N/A"),
        "price": info.get("currentPrice") or info.get("regularMarketPrice"),
        "pe_ratio": info.get("trailingPE"),
        "forward_pe": info.get("forwardPE"),
        "market_cap": info.get("marketCap"),
        "revenue": info.get("totalRevenue"),
        "gross_margin": info.get("grossMargins"),
        "revenue_growth": info.get("revenueGrowth"),
        "eps_trailing": info.get("trailingEps"),
        "eps_forward": info.get("forwardEps"),
        "52w_high": info.get("fiftyTwoWeekHigh"),
        "52w_low": info.get("fiftyTwoWeekLow"),
        "analyst_target": info.get("targetMeanPrice"),
        "recommendation": info.get("recommendationKey", "N/A"),
    }
    return snapshot


def get_earnings_history(ticker: str) -> pd.DataFrame:
    """Get last 4 quarters of EPS actual vs estimate."""
    stock = yf.Ticker(ticker)
    earnings = stock.earnings_dates

    if earnings is None or earnings.empty:
        return pd.DataFrame()

    earnings = earnings.dropna(subset=["EPS Estimate", "Reported EPS"])
    earnings = earnings.head(8)
    earnings = earnings.reset_index()
    earnings.rename(columns={
        "Earnings Date": "date",
        "EPS Estimate": "estimate",
        "Reported EPS": "actual",
        "Surprise(%)": "surprise_pct",
    }, inplace=True)

    return earnings[["date", "estimate", "actual", "surprise_pct"]]


def get_price_history(ticker: str, period: str = "90d") -> pd.DataFrame:
    """Get historical price data for a ticker."""
    stock = yf.Ticker(ticker)
    hist = stock.history(period=period)
    hist = hist.reset_index()
    hist.rename(columns={"Date": "date", "Close": "close"}, inplace=True)
    return hist[["date", "close"]]


def get_earnings_date(ticker: str) -> str | None:
    """Get the next upcoming earnings date for a ticker."""
    stock = yf.Ticker(ticker)
    cal = stock.calendar
    if cal is not None and "Earnings Date" in cal:
        dates = cal["Earnings Date"]
        if isinstance(dates, list) and len(dates) > 0:
            return str(dates[0])
        return str(dates)
    return None


def get_news(ticker: str, company_name: str = "", days: int = 14) -> list[dict]:
    """Fetch recent news headlines for a ticker via NewsAPI."""
    if not NEWS_API_KEY:
        return _get_news_fallback(ticker)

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
        return _get_news_fallback(ticker)


def _get_news_fallback(ticker: str) -> list[dict]:
    """Use yfinance news as a fallback when NewsAPI key is unavailable."""
    stock = yf.Ticker(ticker)
    news = stock.news or []
    return [
        {
            "title": item.get("title", ""),
            "source": item.get("publisher", ""),
            "date": datetime.fromtimestamp(item.get("providerPublishTime", 0)).strftime("%Y-%m-%d"),
            "snippet": item.get("summary", ""),
            "url": item.get("link", ""),
        }
        for item in news[:10]
    ]
