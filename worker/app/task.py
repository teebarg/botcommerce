import asyncio

from arq import cron
from arq.connections import RedisSettings
from core.notifications.setup import create_notification_service
from core.repositories.shop_settings_repository import ShopSettingsRepository
from core.storage import MediaStorageService

from app.config import settings
from app.db import db, session_factory
from app.logger import logger
from app.tasks import all_ecommerce_tasks
from app.tasks.enrich_products import enrich_products
from app.tasks.products import clean_up_dangling


async def startup(ctx):
    """Runs exactly once when the worker container fires up"""
    if not settings.WORKER_ENABLED:
        logger.info("🚨 [SUSPENDED] WORKER_ENABLED is set to False. Suspending background system...")
        # Keep the container alive so Render's health checks don't crash loop,
        while True:
            await asyncio.sleep(3600)

    await db.connect()
    ctx['db_pool'] = db.get_pool()
    async with session_factory() as session:
        repo = ShopSettingsRepository(session)
        shop_settings = await repo.get_all()
    ctx["settings"] = shop_settings
    ctx["notification_srv"] = create_notification_service(shop_settings=shop_settings)
    ctx["storage"] = MediaStorageService()

async def shutdown(ctx):
    """Runs exactly once when the worker gracefully shuts down"""
    logger.debug("🛑 Disconnecting Worker Database Pool...")
    await db.disconnect()

class WorkerSettings:
    functions = [*all_ecommerce_tasks]

    on_startup = startup
    on_shutdown = shutdown


    poll_delay = 5

    cron_jobs = [
        cron(
            enrich_products,
            hour={0, 6, 12, 18},  # Targets execution blocks 3 hours apart
            minute=0,
            name="enrich_products",
            run_at_startup=False,
            keep_result=0
        ),
        cron(
            clean_up_dangling,
            hour=3, minute=0,       # daily at 03:00 server time
            name="dangling_product_cleanup",
            run_at_startup=False,
            keep_result=0
        ),
    ] if settings.CRON_JOBS_ENABLED else []

    redis_settings = RedisSettings.from_dsn(settings.BROKER_URL)
    max_jobs = 10
    job_timeout = 3000
    max_tries = 5
