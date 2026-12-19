import logging
import re
import time
import xml.etree.ElementTree as ET
from datetime import date
from decimal import Decimal
from email.utils import parsedate_to_datetime
from html import unescape
from typing import Any, Dict, List, Tuple

import httpx
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from auth import get_current_user
from database import get_db
from models import AnalysisHistory, Budget, Transaction, User

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/investment-insights",
    tags=["Investment Insights"]
)

# In-memory news cache (15 minutes)
NEWS_CACHE_TTL_SECONDS = 900
_news_cache: Dict[str, Any] = {
    "fetched_at": 0.0,
    "articles": [],
    "source_status": "empty"
}

RSS_FEEDS: List[Tuple[str, str]] = [
    (
        "https://news.google.com/rss/search?q=(Reliance+OR+TCS+OR+Infosys+OR+%22HDFC+Bank%22+OR+%22ICICI+Bank%22+OR+%22Tata+Motors%22+OR+DLF+OR+Airtel)+shares+stock+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
        "Google News · Stocks"
    ),
    (
        "https://news.google.com/rss/search?q=REIT+real+estate+investment+India+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
        "Google News · REITs"
    ),
    (
        "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
        "Economic Times Markets"
    ),
]

# Company keyword -> (Display Name, Sector / Asset Tag)
# Only matched when the company ACTUALLY appears in a fetched news headline.
TRACKED_COMPANIES: List[Tuple[str, str, str]] = [
    (r"\breliance\b|\bril\b", "Reliance Industries", "Stocks · Energy/Telecom"),
    (r"\btcs\b|tata consultancy", "TCS", "Stocks · IT"),
    (r"\binfosys\b|\binfy\b", "Infosys", "Stocks · IT"),
    (r"\bhdfc\s*bank\b", "HDFC Bank", "Stocks · Banking"),
    (r"\bicici\s*bank\b", "ICICI Bank", "Stocks · Banking"),
    (r"\bsbi\b|state bank of india", "SBI", "Stocks · Banking"),
    (r"\baxis bank\b", "Axis Bank", "Stocks · Banking"),
    (r"\bkotak\s*(?:mahindra\s*)?bank\b", "Kotak Mahindra Bank", "Stocks · Banking"),
    (r"\bairtel\b|bharti airtel", "Bharti Airtel", "Stocks · Telecom"),
    (r"\bitc\b", "ITC", "Stocks · FMCG"),
    (r"\bwipro\b", "Wipro", "Stocks · IT"),
    (r"\bhcl\s*tech\b|\bhcltech\b", "HCLTech", "Stocks · IT"),
    (r"\btata motors\b", "Tata Motors", "Stocks · Auto"),
    (r"\btata steel\b", "Tata Steel", "Stocks · Metals"),
    (r"\btata power\b", "Tata Power", "Stocks · Energy"),
    (r"\bmaruti\b", "Maruti Suzuki", "Stocks · Auto"),
    (r"\bmahindra\b|\bm&m\b", "Mahindra & Mahindra", "Stocks · Auto"),
    (r"\bl&t\b|larsen", "Larsen & Toubro", "Stocks · Infra"),
    (r"\badani\b", "Adani Group", "Stocks · Infra/Energy"),
    (r"\bbajaj finance\b", "Bajaj Finance", "Stocks · NBFC"),
    (r"\bsun pharma\b", "Sun Pharma", "Stocks · Pharma"),
    (r"\bntpc\b", "NTPC", "Stocks · Power"),
    (r"\bongc\b", "ONGC", "Stocks · Energy"),
    (r"\bzomato\b|\beternal\b", "Zomato (Eternal)", "Stocks · Consumer Tech"),
    (r"\bswiggy\b", "Swiggy", "Stocks · Consumer Tech"),
    (r"\bpaytm\b", "Paytm", "Stocks · Fintech"),
    (r"\bjio\s*financial\b", "Jio Financial", "Stocks · Financial"),
    (r"\bembassy\b", "Embassy Office Parks REIT", "Real Estate · REIT"),
    (r"\bmindspace\b", "Mindspace REIT", "Real Estate · REIT"),
    (r"\bbrookfield\b", "Brookfield India REIT", "Real Estate · REIT"),
    (r"\bnexus select\b", "Nexus Select Trust REIT", "Real Estate · REIT"),
    (r"\bdlf\b", "DLF", "Real Estate · Stocks"),
    (r"\bgodrej properties\b", "Godrej Properties", "Real Estate · Stocks"),
    (r"\boberoi realty\b", "Oberoi Realty", "Real Estate · Stocks"),
    (r"\bnvidia\b", "NVIDIA", "Global Stocks · AI/Tech"),
    (r"\bapple\b", "Apple", "Global Stocks · Tech"),
    (r"\bmicrosoft\b", "Microsoft", "Global Stocks · Tech"),
    (r"\balphabet\b|\bgoogle\b", "Alphabet (Google)", "Global Stocks · Tech"),
    (r"\bamazon\b", "Amazon", "Global Stocks · Tech"),
    (r"\btesla\b", "Tesla", "Global Stocks · EV/Tech"),
    (r"\bmeta\b", "Meta Platforms", "Global Stocks · Tech"),
    (r"\bnifty\b", "Nifty 50 Index ETF", "Index Funds"),
    (r"\bsensex\b", "Sensex Index ETF", "Index Funds"),
    (r"\bgold\b|\bsovereign gold\b|\bsgb\b", "Gold ETF / SGB", "Gold"),
    (r"\breit\b", "REITs", "Real Estate · REIT"),
]

_HTML_TAG_RE = re.compile(r"<[^>]+>")


def _clean_text(value: str) -> str:
    if not value:
        return ""
    text = unescape(_HTML_TAG_RE.sub(" ", value))
    return re.sub(r"\s+", " ", text).strip()


def _extract_mentions(text: str) -> List[Dict[str, str]]:
    lowered = text.lower()
    found: List[Dict[str, str]] = []
    seen = set()

    for pattern, name, sector in TRACKED_COMPANIES:
        if name in seen:
            continue
        if re.search(pattern, lowered):
            found.append({"name": name, "sector": sector})
            seen.add(name)
            if len(found) >= 3:
                break

    return found


def _infer_asset_class(text: str, mentions: List[Dict[str, str]]) -> str:
    if mentions:
        first_sector = mentions[0]["sector"]
        if "REIT" in first_sector or "Real Estate" in first_sector:
            return "Real Estate"
        if "Gold" in first_sector:
            return "Gold"
        if "Index" in first_sector:
            return "Index Funds"
        return "Stocks"

    lowered = text.lower()
    if any(k in lowered for k in ["reit", "real estate", "property", "housing"]):
        return "Real Estate"
    if any(k in lowered for k in ["bond", "rbi", "treasury", "fixed deposit", "g-sec", "debt fund"]):
        return "Bonds / Debt"
    if any(k in lowered for k in ["gold", "silver", "commodity"]):
        return "Gold"
    if any(k in lowered for k in ["mutual fund", "sip", "etf", "index"]):
        return "Index Funds"
    return "Stocks"


def _parse_rss_xml(xml_text: str, fallback_source: str) -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return items

    for elem in root.findall(".//item"):
        raw_title = elem.findtext("title") or ""
        link = (elem.findtext("link") or "").strip()
        pub_date_raw = (elem.findtext("pubDate") or "").strip()
        description = _clean_text(elem.findtext("description") or "")
        source_el = elem.find("source")
        source = (
            source_el.text.strip()
            if source_el is not None and source_el.text
            else fallback_source
        )

        # Google News titles often end with " - Publisher Name"
        title = _clean_text(raw_title)
        if " - " in title and source_el is not None and source_el.text:
            parts = title.rsplit(" - ", 1)
            if len(parts[0]) > 15:
                title = parts[0].strip()

        if not title or not link:
            continue

        published_iso = None
        published_ts = 0.0
        if pub_date_raw:
            try:
                dt = parsedate_to_datetime(pub_date_raw)
                published_iso = dt.isoformat()
                published_ts = dt.timestamp()
            except (TypeError, ValueError):
                pass

        combined = f"{title} {description}"
        mentions = _extract_mentions(title)

        items.append({
            "title": title,
            "url": link,
            "source": source,
            "published_at": published_iso,
            "published_ts": published_ts,
            "summary": (
                description[:180] + ("…" if len(description) > 180 else "")
                if description and description.lower() != title.lower()
                else ""
            ),
            "companies": mentions,
            "asset_class": _infer_asset_class(combined, mentions)
        })

    return items


async def fetch_latest_market_news(force_refresh: bool = False) -> Tuple[List[Dict[str, Any]], str]:
    now = time.time()
    if (
        not force_refresh
        and _news_cache["articles"]
        and (now - _news_cache["fetched_at"]) < NEWS_CACHE_TTL_SECONDS
    ):
        return _news_cache["articles"], _news_cache["source_status"]

    collected: List[Dict[str, Any]] = []
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; SmartExpenseAnalyzer/1.0)"
    }

    try:
        async with httpx.AsyncClient(
            timeout=8.0,
            follow_redirects=True,
            headers=headers
        ) as client:
            for url, label in RSS_FEEDS:
                try:
                    resp = await client.get(url)
                    if resp.status_code == 200 and resp.text:
                        collected.extend(_parse_rss_xml(resp.text, label))
                except Exception as exc:
                    logger.warning("Failed fetching RSS feed %s: %s", url, exc)
    except Exception as exc:
        logger.warning("HTTP client error fetching market news: %s", exc)

    # Deduplicate by normalized title
    unique: List[Dict[str, Any]] = []
    seen_titles = set()
    for item in collected:
        key = re.sub(r"[^a-z0-9]+", " ", item["title"].lower()).strip()[:70]
        if not key or key in seen_titles:
            continue
        seen_titles.add(key)
        unique.append(item)

    # Prioritize articles mentioning specific companies/REITs, then recency
    unique.sort(
        key=lambda x: (
            1 if x["companies"] else 0,
            x["published_ts"]
        ),
        reverse=True
    )

    # Keep top 8 crisp articles and drop internal sort timestamp
    final_articles = []
    for item in unique[:8]:
        article = dict(item)
        article.pop("published_ts", None)
        final_articles.append(article)

    status = "live" if final_articles else "unavailable"
    if final_articles:
        _news_cache["fetched_at"] = now
        _news_cache["articles"] = final_articles
        _news_cache["source_status"] = status

    return final_articles, status


def _build_allocation(surplus: float) -> List[Dict[str, Any]]:
    plan = [
        {
            "key": "stocks",
            "category": "Stocks & Index ETFs",
            "percentage": 45,
            "risk": "Moderate–High",
            "horizon": "5+ years",
            "examples": "Nifty 50 / Sensex Index ETFs, blue-chip large-cap stocks",
            "rationale": "Long-term wealth compounding above inflation."
        },
        {
            "key": "real_estate",
            "category": "Real Estate (REITs)",
            "percentage": 25,
            "risk": "Moderate",
            "horizon": "3–5+ years",
            "examples": "Listed REITs (Embassy, Mindspace, Brookfield, Nexus Select) for small ticket sizes",
            "rationale": "Commercial real estate exposure & rental yield without large down payments."
        },
        {
            "key": "fixed_income",
            "category": "Bonds & Fixed Income",
            "percentage": 20,
            "risk": "Low",
            "horizon": "1–3 years",
            "examples": "Government bonds, corporate bond funds, short-term FDs",
            "rationale": "Stability and predictable income to balance equity volatility."
        },
        {
            "key": "emergency",
            "category": "Liquid Emergency Reserve",
            "percentage": 10,
            "risk": "Very Low",
            "horizon": "Instant",
            "examples": "Liquid mutual funds or high-yield savings account",
            "rationale": "Keeps cash accessible for unexpected bills."
        }
    ]

    result = []
    for item in plan:
        result.append({
            **item,
            "amount": round(surplus * (item["percentage"] / 100.0), 2)
        })
    return result


@router.get("")
async def get_investment_insights(
    refresh_news: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()
    month_start = date(today.year, today.month, 1)

    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id)
        .all()
    )

    transactions = (
        db.query(Transaction)
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.transaction_date >= month_start,
            Transaction.transaction_date <= today
        )
        .all()
    )

    latest_history = (
        db.query(AnalysisHistory)
        .filter(AnalysisHistory.user_id == current_user.id)
        .order_by(AnalysisHistory.created_at.desc())
        .first()
    )

    total_budget = sum((b.monthly_budget for b in budgets), Decimal("0"))
    expense_txns = [t for t in transactions if t.transaction_type == "expense"]
    total_spent = sum((t.amount for t in expense_txns), Decimal("0"))
    total_income = sum(
        (t.amount for t in transactions if t.transaction_type == "income"),
        Decimal("0")
    )

    budget_float = float(total_budget)
    spent_float = float(total_spent)
    difference = round(budget_float - spent_float, 2)
    utilization_pct = (
        round((spent_float / budget_float) * 100, 1)
        if budget_float > 0
        else 0.0
    )

    # Pull overall summary from latest AI report if available
    ai_overall_summary = ""
    ai_general_tips: List[str] = []
    if latest_history and isinstance(latest_history.analysis_result, dict):
        ai_overall_summary = latest_history.analysis_result.get(
            "overall_savings_summary", ""
        )
        raw_tips = latest_history.analysis_result.get(
            "general_recommendations", []
        )
        if isinstance(raw_tips, list):
            ai_general_tips = [str(t) for t in raw_tips[:3]]

    # Build top drivers (percentages only for compact visual breakdown)
    driver_totals: Dict[str, float] = {}
    for txn in expense_txns:
        cat = txn.category or "Other"
        driver_totals[cat] = driver_totals.get(cat, 0.0) + float(txn.amount)

    top_drivers = [
        {
            "category": cat,
            "amount": round(amt, 2),
            "share_pct": (
                round((amt / spent_float) * 100, 1)
                if spent_float > 0
                else 0.0
            )
        }
        for cat, amt in sorted(
            driver_totals.items(),
            key=lambda kv: kv[1],
            reverse=True
        )[:4]
    ]

    if total_budget <= 0:
        return {
            "status": "no_budget",
            "month": today.strftime("%B %Y"),
            "total_budget": 0.0,
            "total_spent": round(spent_float, 2),
            "total_income": round(float(total_income), 2),
            "difference": 0.0,
            "utilization_pct": 0.0,
            "disclaimer": "Set monthly budgets to unlock surplus investment planning or overspending guidance."
        }

    # OVER BUDGET: Overall strategic insight only (NOT per-category plain text)
    if spent_float > budget_float:
        overspent = round(spent_float - budget_float, 2)
        top_cat = top_drivers[0] if top_drivers else None

        overall_insight = (
            f"Overall spending for {today.strftime('%B %Y')} has exceeded your total "
            f"monthly budget by ₹{overspent:,.2f} ({utilization_pct:.1f}% utilized)."
        )
        if top_cat:
            overall_insight += (
                f" Your largest share comes from {top_cat['category']} "
                f"({top_cat['share_pct']:.1f}% of total spending)."
            )

        action_plan = [
            f"Pause discretionary purchases until spending drops by ₹{overspent:,.2f} to bring the month back within budget.",
            "Focus first on variable outflows rather than fixed essentials when trimming overall monthly cost.",
            "Re-evaluate your total monthly budget limit if recurring expenses consistently exceed the current target."
        ]

        return {
            "status": "over_budget",
            "month": today.strftime("%B %Y"),
            "total_budget": round(budget_float, 2),
            "total_spent": round(spent_float, 2),
            "total_income": round(float(total_income), 2),
            "difference": difference,
            "overspent_amount": overspent,
            "utilization_pct": utilization_pct,
            "overall_insight": overall_insight,
            "ai_overall_summary": ai_overall_summary,
            "action_plan": action_plan,
            "top_drivers": top_drivers,
            "allocation": [],
            "news": [],
            "news_status": "not_applicable",
            "mentioned_companies": [],
            "disclaimer": "Guidance is generated from your overall monthly budget and recorded transactions."
        }

    # UNDER BUDGET: Calculate investable surplus + fetch live market news & company signals
    surplus = round(budget_float - spent_float, 2)
    allocation = _build_allocation(surplus) if surplus > 0 else []
    news_items, news_status = await fetch_latest_market_news(
        force_refresh=refresh_news
    )

    # Aggregate unique companies actually mentioned across live news articles
    company_counts: Dict[str, Dict[str, Any]] = {}
    for article in news_items:
        for company in article.get("companies", []):
            name = company["name"]
            if name not in company_counts:
                company_counts[name] = {
                    "name": name,
                    "sector": company["sector"],
                    "mentions": 0,
                    "latest_headline": article["title"],
                    "url": article["url"]
                }
            company_counts[name]["mentions"] += 1

    mentioned_companies = sorted(
        company_counts.values(),
        key=lambda c: c["mentions"],
        reverse=True
    )[:6]

    return {
        "status": "under_budget" if surplus > 0 else "on_budget",
        "month": today.strftime("%B %Y"),
        "total_budget": round(budget_float, 2),
        "total_spent": round(spent_float, 2),
        "total_income": round(float(total_income), 2),
        "difference": difference,
        "surplus_amount": surplus,
        "utilization_pct": utilization_pct,
        "overall_insight": (
            f"You are ₹{surplus:,.2f} under your total monthly budget "
            f"({utilization_pct:.1f}% used). Putting this surplus to work can help "
            "build long-term wealth across diversified asset classes."
            if surplus > 0
            else f"You have matched your total monthly budget for {today.strftime('%B %Y')}."
        ),
        "ai_overall_summary": ai_overall_summary,
        "ai_general_tips": ai_general_tips,
        "top_drivers": top_drivers,
        "allocation": allocation,
        "news": news_items,
        "news_status": news_status,
        "mentioned_companies": mentioned_companies,
        "disclaimer": (
            "Informational only — not licensed financial advice. Company highlights are "
            "extracted directly from the latest public market news headlines; verify with "
            "your own research or a SEBI-registered advisor before investing."
        )
    }
