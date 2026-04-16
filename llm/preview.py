import os
import anthropic
from dotenv import load_dotenv
from llm.prompts import EARNINGS_PREVIEW_SYSTEM, build_preview_prompt

load_dotenv()

CLIENT = None


def _get_client() -> anthropic.Anthropic:
    global CLIENT
    if CLIENT is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY is not set in your .env file.")
        CLIENT = anthropic.Anthropic(api_key=api_key)
    return CLIENT


def generate_earnings_preview(
    ticker: str,
    company_name: str,
    snapshot: dict,
    news: list[dict],
) -> str:
    """Send aggregated data to Claude and return a structured earnings preview."""
    client = _get_client()
    prompt = build_preview_prompt(ticker, company_name, snapshot, news)

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=EARNINGS_PREVIEW_SYSTEM,
        messages=[{"role": "user", "content": prompt}],
    )

    return message.content[0].text
