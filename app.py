import streamlit as st
from data.database import init_db, get_watchlist, add_ticker, remove_ticker, update_ticker
from data.fetcher import get_financial_snapshot, get_earnings_history, get_price_history, get_news, get_earnings_date
from llm.preview import generate_earnings_preview
from ui.components import (
    render_financial_snapshot,
    render_eps_chart,
    render_price_chart,
    render_news_feed,
    render_ai_preview,
)

st.set_page_config(page_title="EarningsEdge", page_icon="📈", layout="wide")

init_db()

# ── Sidebar ──────────────────────────────────────────────────────────────────

with st.sidebar:
    st.title("📈 EarningsEdge")
    st.caption("AI-Powered Earnings Research")
    st.divider()

    # Add ticker
    st.subheader("Watchlist")
    with st.form("add_ticker_form", clear_on_submit=True):
        new_ticker = st.text_input("Add Ticker", placeholder="e.g. NVDA")
        new_bias = st.selectbox("Bias", ["neutral", "long", "short"])
        submitted = st.form_submit_button("Add")
        if submitted and new_ticker:
            success = add_ticker(new_ticker.strip().upper(), new_bias)
            if success:
                st.success(f"Added {new_ticker.upper()}")
            else:
                st.warning(f"{new_ticker.upper()} already in watchlist.")

    st.divider()

    # Show watchlist and allow selection
    watchlist = get_watchlist()
    if not watchlist:
        st.info("No tickers yet. Add one above.")
        selected_ticker = None
    else:
        ticker_options = [item["ticker"] for item in watchlist]
        selected_ticker = st.radio("Select Ticker", ticker_options)

# ── Main Content ──────────────────────────────────────────────────────────────

if not selected_ticker:
    st.title("Welcome to EarningsEdge")
    st.write("Add a ticker in the sidebar to get started.")
    st.stop()

# Find the selected watchlist item
selected_item = next((i for i in watchlist if i["ticker"] == selected_ticker), {})

st.title(f"{selected_ticker}")

# Earnings date banner
earnings_date = get_earnings_date(selected_ticker)
if earnings_date:
    st.info(f"Next Earnings Date: **{earnings_date}**")

tabs = st.tabs(["Overview", "Financials", "News", "AI Preview"])

# ── Tab 1: Overview ───────────────────────────────────────────────────────────
with tabs[0]:
    st.subheader("Financial Snapshot")
    with st.spinner("Loading data..."):
        snapshot = get_financial_snapshot(selected_ticker)
    st.write(f"**{snapshot.get('name', selected_ticker)}**")
    render_financial_snapshot(snapshot)

    st.divider()

    # Bias & notes editor
    st.subheader("My Notes")
    col1, col2 = st.columns([1, 3])
    with col1:
        bias = st.selectbox(
            "Bias",
            ["neutral", "long", "short"],
            index=["neutral", "long", "short"].index(selected_item.get("bias", "neutral")),
            key="bias_select",
        )
    with col2:
        notes = st.text_area(
            "Notes",
            value=selected_item.get("notes", ""),
            height=120,
            key="notes_area",
        )

    col_save, col_remove = st.columns([1, 5])
    with col_save:
        if st.button("Save"):
            update_ticker(selected_ticker, bias=bias, notes=notes)
            st.success("Saved!")
    with col_remove:
        if st.button("Remove from Watchlist", type="secondary"):
            remove_ticker(selected_ticker)
            st.rerun()

# ── Tab 2: Financials ─────────────────────────────────────────────────────────
with tabs[1]:
    st.subheader("EPS History — Actual vs Estimate")
    with st.spinner("Loading earnings history..."):
        earnings_df = get_earnings_history(selected_ticker)
    render_eps_chart(earnings_df, selected_ticker)

    st.subheader("90-Day Price Performance")
    with st.spinner("Loading price history..."):
        price_df = get_price_history(selected_ticker)
    render_price_chart(price_df, selected_ticker)

# ── Tab 3: News ───────────────────────────────────────────────────────────────
with tabs[2]:
    st.subheader(f"Recent News — {selected_ticker}")
    with st.spinner("Fetching headlines..."):
        news = get_news(selected_ticker, company_name=snapshot.get("name", ""))
    render_news_feed(news)

# ── Tab 4: AI Preview ─────────────────────────────────────────────────────────
with tabs[3]:
    st.subheader("AI Earnings Preview")
    st.caption("Powered by Claude — generated on demand from live financial data and recent news.")

    if st.button("Generate Earnings Preview", type="primary"):
        with st.spinner("Asking Claude to analyze the data..."):
            try:
                # Reuse data already fetched above where possible
                if "snapshot" not in dir():
                    snapshot = get_financial_snapshot(selected_ticker)
                if "news" not in dir():
                    news = get_news(selected_ticker, company_name=snapshot.get("name", ""))

                preview = generate_earnings_preview(
                    ticker=selected_ticker,
                    company_name=snapshot.get("name", selected_ticker),
                    snapshot=snapshot,
                    news=news,
                )
                st.session_state[f"preview_{selected_ticker}"] = preview
            except ValueError as e:
                st.error(str(e))

    if f"preview_{selected_ticker}" in st.session_state:
        render_ai_preview(st.session_state[f"preview_{selected_ticker}"])

        # Export as markdown
        st.download_button(
            label="Download as Markdown",
            data=st.session_state[f"preview_{selected_ticker}"],
            file_name=f"{selected_ticker}_earnings_preview.md",
            mime="text/markdown",
        )
