import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from data.database import init_db, get_watchlist, add_ticker, remove_ticker, update_ticker
from data.fetcher import (
    get_financial_snapshot,
    get_earnings_history,
    get_price_history,
    get_news,
    get_earnings_date,
)
from llm.preview import generate_earnings_preview

app = FastAPI(title="EarningsEdge API")

default_origins = "http://localhost:5173,http://127.0.0.1:5173"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


# ── Models ────────────────────────────────────────────────────────────────────

class AddTickerRequest(BaseModel):
    ticker: str
    bias: str = "neutral"


class UpdateTickerRequest(BaseModel):
    bias: Optional[str] = None
    notes: Optional[str] = None


# ── Watchlist ─────────────────────────────────────────────────────────────────

@app.get("/api/watchlist")
def api_get_watchlist():
    items = get_watchlist()
    for item in items:
        if item.get("added_at"):
            item["added_at"] = str(item["added_at"])
    return items


@app.post("/api/watchlist")
def api_add_ticker(body: AddTickerRequest):
    success = add_ticker(body.ticker.upper().strip(), body.bias)
    if not success:
        raise HTTPException(status_code=409, detail=f"{body.ticker.upper()} already in watchlist.")
    return {"ok": True}


@app.delete("/api/watchlist/{ticker}")
def api_remove_ticker(ticker: str):
    remove_ticker(ticker.upper())
    return {"ok": True}


@app.patch("/api/watchlist/{ticker}")
def api_update_ticker(ticker: str, body: UpdateTickerRequest):
    update_ticker(ticker.upper(), bias=body.bias, notes=body.notes)
    return {"ok": True}


# ── Market Data ───────────────────────────────────────────────────────────────

@app.get("/api/snapshot/{ticker}")
def api_snapshot(ticker: str):
    try:
        return get_financial_snapshot(ticker.upper())
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/earnings/{ticker}")
def api_earnings(ticker: str):
    try:
        df = get_earnings_history(ticker.upper())
        if df.empty:
            return []
        df["date"] = df["date"].astype(str).str[:10]
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/price/{ticker}")
def api_price(ticker: str):
    try:
        df = get_price_history(ticker.upper())
        if df.empty:
            return []
        df["date"] = df["date"].astype(str).str[:10]
        return df.to_dict(orient="records")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/news/{ticker}")
def api_news(ticker: str, company: str = ""):
    try:
        return get_news(ticker.upper(), company_name=company)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/earnings-date/{ticker}")
def api_earnings_date(ticker: str):
    try:
        date = get_earnings_date(ticker.upper())
        return {"date": date}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── AI Preview ────────────────────────────────────────────────────────────────

@app.post("/api/preview/{ticker}")
def api_preview(ticker: str):
    try:
        snapshot = get_financial_snapshot(ticker.upper())
        news = get_news(ticker.upper(), company_name=snapshot.get("name", ""))
        preview = generate_earnings_preview(
            ticker=ticker.upper(),
            company_name=snapshot.get("name", ticker),
            snapshot=snapshot,
            news=news,
        )
        return {"preview": preview}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
