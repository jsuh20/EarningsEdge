import streamlit as st
import plotly.graph_objects as go
import pandas as pd


def render_financial_snapshot(snapshot: dict):
    """Render key financial metrics as a grid of metric cards."""
    col1, col2, col3, col4 = st.columns(4)

    def fmt_large(val):
        if val is None:
            return "N/A"
        if val >= 1e12:
            return f"${val/1e12:.2f}T"
        if val >= 1e9:
            return f"${val/1e9:.2f}B"
        if val >= 1e6:
            return f"${val/1e6:.2f}M"
        return f"${val:,.0f}"

    def fmt_pct(val):
        return f"{val*100:.1f}%" if val is not None else "N/A"

    def fmt_val(val, prefix="", suffix=""):
        return f"{prefix}{val:.2f}{suffix}" if val is not None else "N/A"

    with col1:
        st.metric("Price", fmt_val(snapshot.get("price"), "$"))
        st.metric("Market Cap", fmt_large(snapshot.get("market_cap")))

    with col2:
        st.metric("P/E (Trailing)", fmt_val(snapshot.get("pe_ratio"), suffix="x"))
        st.metric("P/E (Forward)", fmt_val(snapshot.get("forward_pe"), suffix="x"))

    with col3:
        st.metric("EPS (TTM)", fmt_val(snapshot.get("eps_trailing"), "$"))
        st.metric("EPS (Fwd)", fmt_val(snapshot.get("eps_forward"), "$"))

    with col4:
        st.metric("Gross Margin", fmt_pct(snapshot.get("gross_margin")))
        st.metric("Revenue Growth", fmt_pct(snapshot.get("revenue_growth")))

    st.caption(
        f"Sector: {snapshot.get('sector', 'N/A')} | "
        f"Analyst Target: {fmt_val(snapshot.get('analyst_target'), '$')} | "
        f"Recommendation: {snapshot.get('recommendation', 'N/A').upper()}"
    )


def render_eps_chart(earnings_df: pd.DataFrame, ticker: str):
    """Render EPS actual vs estimate bar chart for last 4 quarters."""
    if earnings_df.empty:
        st.info("No EPS history data available.")
        return

    df = earnings_df.head(4).iloc[::-1].reset_index(drop=True)
    labels = df["date"].astype(str).str[:10].tolist()

    fig = go.Figure()
    fig.add_trace(go.Bar(name="Estimate", x=labels, y=df["estimate"], marker_color="#6c757d"))
    fig.add_trace(go.Bar(name="Actual", x=labels, y=df["actual"], marker_color="#0d6efd"))

    fig.update_layout(
        title=f"{ticker} — EPS: Actual vs Estimate",
        barmode="group",
        xaxis_title="Quarter",
        yaxis_title="EPS ($)",
        legend=dict(orientation="h", y=1.1),
        height=350,
        margin=dict(t=60, b=40),
    )
    st.plotly_chart(fig, use_container_width=True)


def render_price_chart(price_df: pd.DataFrame, ticker: str):
    """Render price performance line chart."""
    if price_df.empty:
        st.info("No price history available.")
        return

    fig = go.Figure()
    fig.add_trace(go.Scatter(
        x=price_df["date"],
        y=price_df["close"],
        mode="lines",
        name=ticker,
        line=dict(color="#0d6efd", width=2),
    ))
    fig.update_layout(
        title=f"{ticker} — 90-Day Price Performance",
        xaxis_title="Date",
        yaxis_title="Price ($)",
        height=350,
        margin=dict(t=60, b=40),
    )
    st.plotly_chart(fig, use_container_width=True)


def render_news_feed(news: list[dict]):
    """Render news headlines as expandable cards."""
    if not news:
        st.info("No recent news found.")
        return

    for article in news:
        with st.expander(f"[{article['date']}] {article['source']} — {article['title']}"):
            if article.get("snippet"):
                st.write(article["snippet"])
            if article.get("url"):
                st.markdown(f"[Read full article]({article['url']})")


def render_ai_preview(preview_text: str):
    """Render the LLM-generated earnings preview as markdown."""
    st.markdown(preview_text)
