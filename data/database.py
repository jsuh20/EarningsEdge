import os
from sqlalchemy import create_engine, Column, String, Text, DateTime
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from datetime import datetime

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///earningsedge.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
Session = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


class WatchlistItem(Base):
    __tablename__ = "watchlist"

    ticker = Column(String, primary_key=True)
    bias = Column(String, default="neutral")  # "long", "short", "neutral"
    notes = Column(Text, default="")
    added_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


def init_db():
    Base.metadata.create_all(engine)


def get_watchlist() -> list[dict]:
    with Session() as session:
        items = session.query(WatchlistItem).order_by(WatchlistItem.added_at).all()
        return [
            {
                "ticker": item.ticker,
                "bias": item.bias,
                "notes": item.notes,
                "added_at": item.added_at,
            }
            for item in items
        ]


def add_ticker(ticker: str, bias: str = "neutral") -> bool:
    ticker = ticker.upper().strip()
    with Session() as session:
        existing = session.get(WatchlistItem, ticker)
        if existing:
            return False
        session.add(WatchlistItem(ticker=ticker, bias=bias))
        session.commit()
        return True


def remove_ticker(ticker: str):
    ticker = ticker.upper().strip()
    with Session() as session:
        item = session.get(WatchlistItem, ticker)
        if item:
            session.delete(item)
            session.commit()


def update_ticker(ticker: str, bias: str = None, notes: str = None):
    ticker = ticker.upper().strip()
    with Session() as session:
        item = session.get(WatchlistItem, ticker)
        if not item:
            return
        if bias is not None:
            item.bias = bias
        if notes is not None:
            item.notes = notes
        item.updated_at = datetime.utcnow()
        session.commit()
