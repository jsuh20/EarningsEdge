EARNINGS_PREVIEW_SYSTEM = """You are a senior equity research analyst at a technology-focused hedge fund.
You produce concise, structured earnings previews that help analysts quickly orient themselves before an earnings call.
Be direct, specific, and data-driven. Avoid filler language."""

EARNINGS_PREVIEW_TEMPLATE = """
Generate a structured earnings preview for {ticker} ({company_name}) based on the data below.

--- FINANCIAL SNAPSHOT ---
{financial_snapshot}

--- RECENT NEWS HEADLINES ---
{news_headlines}

--- OUTPUT FORMAT (use exactly these headers) ---

## Key Metrics to Watch
- List 3-5 specific metrics or guidance items that will be most important this quarter

## Bull Thesis
2-3 sentences on why the stock could outperform expectations.

## Bear Thesis
2-3 sentences on the key risks and why the stock could disappoint.

## Key Risks & Catalysts
- Risk 1
- Risk 2
- Catalyst 1
- Catalyst 2

## Suggested Earnings Call Questions
1. Question one
2. Question two
3. Question three
"""


def build_preview_prompt(ticker: str, company_name: str, snapshot: dict, news: list[dict]) -> str:
    financial_lines = []
    for k, v in snapshot.items():
        if v is not None and k != "ticker" and k != "name":
            financial_lines.append(f"  {k}: {v}")
    financial_snapshot = "\n".join(financial_lines)

    news_lines = []
    for i, article in enumerate(news[:10], 1):
        news_lines.append(
            f"  {i}. [{article['date']}] {article['source']}: {article['title']}"
        )
        if article.get("snippet"):
            news_lines.append(f"     {article['snippet'][:150]}")
    news_headlines = "\n".join(news_lines) if news_lines else "  No recent headlines found."

    return EARNINGS_PREVIEW_TEMPLATE.format(
        ticker=ticker,
        company_name=company_name,
        financial_snapshot=financial_snapshot,
        news_headlines=news_headlines,
    )
