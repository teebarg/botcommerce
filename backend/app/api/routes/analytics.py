from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Request
from pydantic import BaseModel

from app.core.decorators import limit
from app.core.dependencies.cache import CacheDep
from app.core.logging import get_logger
from app.core.permissions import require_admin
from app.models.generic import Message

router = APIRouter()

logger = get_logger(__name__)

FUNNELS: dict[str, list[str]] = {
    "push": [
        "push_prompt_shown",
        "push_dismissed_backdrop",
        "push_dismissed_not_now",
        "push_cta_clicked",
        "push_unsupported_browser",
        "push_already_blocked",
        "push_permission_granted",
        "push_permission_denied",
        "push_subscribed",
        "push_sync_failed",
        "push_subscribe_failed",
        "push_message_delivered",
        "push_message_opened",
        "push_message_clicked",
        "push_message_dismissed",
    ],
    # /card link-in-bio page: views, which button was tapped, and visits that left with no tap.
    "card": [
        "card_viewed",
        "card_click_whatsapp",
        "card_click_telegram",
        "card_click_store",
        "card_click_tiktok",
        "card_click_instagram",
        "card_click_facebook",
        "card_click_email",
        "card_no_click",
    ],
    # /collections campaign. Counted once per browser tab session, so read each step
    # as "share of visitors" (share_of_first), not as a strict step-by-step chain.
    "collections": [
        "col_viewed",
        "col_scrolled_more",
        "col_photos_opened",
        "col_options_opened",
        "col_add_clicked",
        "col_whatsapp_clicked",
        "col_checkout_clicked",
        "col_signin_wall",
        "col_checkout_reached",
    ],
    "sales": [
        "product_added_to_cart",
        "checkout_started",
    ],
}

COUNTER_TTL_SECONDS: int = 30 * 24 * 60 * 60

ALLOWED_EVENTS: frozenset[str] = frozenset(e for events in FUNNELS.values() for e in events)


def _total_key(event: str) -> str:
    return f"analytics:event:{event}:total"


def _daily_key(event: str, date_str: str) -> str:
    return f"analytics:event:{event}:{date_str}"


class EventIn(BaseModel):
    event: str
    url: str | None = None
    meta: dict[str, Any] | None = None
    ts: str | None = None


@router.post("/event")
@limit("120/minute")
async def record_event(
    request: Request, payload: EventIn, cache_srv: CacheDep, background_tasks: BackgroundTasks
):
    if payload.event not in ALLOWED_EVENTS:
        return Message(message="success")

    async def log_event():
        try:
            date_str: str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            daily_key: str = _daily_key(payload.event, date_str)
            async with cache_srv.redis.pipeline(transaction=False) as pipe:
                pipe.incr(_total_key(payload.event))
                pipe.incr(daily_key)
                pipe.expire(daily_key, COUNTER_TTL_SECONDS)
                await pipe.execute()
        except Exception as e:
            logger.error(f"Error recording event: {e}")
            pass

    background_tasks.add_task(log_event)
    return Message(message="success")


@router.get("/funnel/{name}", dependencies=[Depends(require_admin)])
async def funnel(cache_srv: CacheDep, name: str):
    """
    All-time counts per event in the named funnel (see FUNNELS above),
    plus conversion between each consecutive step and overall
    first-step -> last-step conversion.
    """
    events: list[str] | None = FUNNELS.get(name)
    if not events:
        return {"error": f"Unknown funnel '{name}'. Known funnels: {list(FUNNELS)}"}

    keys: list[str] = [_total_key(e) for e in events]
    values = await cache_srv.redis.mget(keys)
    counts = {event: int(v or 0) for event, v in zip(events, values)}

    steps = []
    for i, event in enumerate(events):
        step = {"event": event, "count": counts[event]}
        if i > 0:
            prev_count = counts[events[i - 1]]
            step["conversion_from_previous"] = (
                round(counts[event] / prev_count, 3) if prev_count else None
            )
        first_count = counts[events[0]]
        step["share_of_first"] = round(counts[event] / first_count, 3) if first_count else None
        steps.append(step)

    first, last = counts[events[0]], counts[events[-1]]
    return {
        "funnel": name,
        "steps": steps,
        "overall_conversion": round(last / first, 3) if first else None,
    }


@router.get("/funnel/{name}/daily", dependencies=[Depends(require_admin)])
async def funnel_daily(cache_srv: CacheDep, name: str, days: int = Query(default=7, ge=1, le=30)):
    """Per-day counts for the named funnel (max 30 — older days expire)."""
    events: list[str] | None = FUNNELS.get(name)
    if not events:
        return {"error": f"Unknown funnel '{name}'. Known funnels: {list(FUNNELS)}"}

    today = datetime.now(timezone.utc).date()
    dates: list[str] = [
        (today - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)
    ]

    # One MGET for every day instead of one round trip per day.
    all_keys: list[str] = [_daily_key(e, d) for d in dates for e in events]
    values = await cache_srv.redis.mget(all_keys)

    result = []
    for day_index, date_str in enumerate(dates):
        chunk = values[day_index * len(events) : (day_index + 1) * len(events)]
        result.append(
            {
                "date": date_str,
                "counts": {event: int(v or 0) for event, v in zip(events, chunk)},
            }
        )

    return result