import asyncio
from typing import Any

import meilisearch
from meilisearch.errors import MeilisearchTimeoutError

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

REQUIRED_FILTERABLES: list[str] = [
    "id",
    "categories.id",
    "categories.slug",
    "collections.id",
    "collections.slug",
    "name",
    "max_price",
    "min_price",
    "active",
    "sizes",
    "colors",
    "ages",
    "widths",
    "lengths",
    "in_stock",
    "attribute_facets",
]
# How long a write waits for Meilisearch to finish indexing before we invalidate caches.
# Invalidating earlier makes clients refetch old documents and cache them again.
INDEX_WAIT_MS = 15_000

REQUIRED_SORTABLES: list[str] = [
    "id",
    "random_score",
    "created_at",
    "max_price",
    "min_price",
]


class MeilisearchEngine:
    def __init__(self):
        self.index_name = settings.MEILI_PRODUCTS_INDEX
        self.client = meilisearch.Client(settings.MEILI_HOST, settings.MEILI_MASTER_KEY)

    async def configure_index(self):
        meili_index = self.client.index(self.index_name)

        meili_index.update_searchable_attributes(
            [
                "name",
                "status",
                "categories.name",
                "collections.name",
                "description",
            ]
        )

        meili_index.update_filterable_attributes(REQUIRED_FILTERABLES)
        meili_index.update_sortable_attributes(REQUIRED_SORTABLES)
        meili_index.update_displayed_attributes(None)

    def get_document_by_id(self, doc_id: str):
        meili_index = self.client.index(self.index_name)
        if not meili_index:
            return None
        try:
            doc = meili_index.get_document(doc_id)
            return dict(doc)
        except Exception as e:
            logger.error(f"Error fetching document by ID: {e}")
            return None

    def get_documents_by_filter(self, filter_str: str, limit: int) -> list:
        meili_index = self.client.index(self.index_name)
        if not meili_index:
            return []
        try:
            results = meili_index.get_documents({"filter": filter_str, "limit": limit})
            return results.results
        except Exception as e:
            logger.error(f"Error fetching documents by filter: {e}")
            return []

    async def get_document(
        self,
        document_id: int | str,
    ) -> dict:
        document = self.client.index(self.index_name).get_document(str(document_id))
        return dict(document)

    async def search_index(self, query: str, options: dict) -> dict:
        meili_index = self.client.index(self.index_name)
        if not meili_index:
            logger.warning("Search dropped: Meilisearch index is unavailable.")
            return {
                "hits": [],
                "nbHits": 0,
                "exhaustiveNbHits": False,
                "query": query,
                "limit": 0,
                "offset": 0,
                "processingTimeMs": 0,
            }

        try:
            # The meilisearch client is synchronous; run it off the event loop.
            return await asyncio.to_thread(meili_index.search, query, options)
        except Exception as e:
            logger.error(f"Error during search query: {e}")
            return {"hits": [], "nbHits": 0}

    async def search(
        self,
        query: str,
        *,
        filters: str | None = None,
        facets: list[str] | None = None,
        sort: list[str] | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> dict[str, Any]:

        search_params = {
            "page": page,
            "hitsPerPage": limit,
        }

        if filters:
            search_params["filter"] = filters

        if facets:
            search_params["facets"] = facets

        if sort:
            search_params["sort"] = sort

        return await asyncio.to_thread(
            self.client.index(self.index_name).search,
            query,
            search_params,
        )

    async def _wait(self, task_info, action: str) -> None:
        """Block until Meilisearch has actually applied the task (add/delete is async on its side)."""
        try:
            task = await asyncio.to_thread(
                self.client.wait_for_task, task_info.task_uid, timeout_in_ms=INDEX_WAIT_MS
            )
            if getattr(task, "status", None) == "failed":
                logger.error(f"Meilisearch {action} task {task_info.task_uid} failed: {getattr(task, 'error', None)}")
        except MeilisearchTimeoutError:
            logger.warning(f"Meilisearch {action} task {task_info.task_uid} still running after {INDEX_WAIT_MS}ms")

    async def index(self, documents: list[dict[str, Any]]) -> None:
        if not documents:
            return
        task_info = await asyncio.to_thread(
            self.client.index(self.index_name).add_documents,
            documents,
            primary_key="id",
        )
        await self._wait(task_info, "index")

    async def delete(
        self,
        document_ids: list[str | int],
    ) -> None:
        if not document_ids:
            return
        task_info = await asyncio.to_thread(
            self.client.index(self.index_name).delete_documents,
            document_ids,
        )
        await self._wait(task_info, "delete")

    async def clear(
        self,
    ) -> None:
        task_info = await asyncio.to_thread(self.client.index(self.index_name).delete_all_documents)
        await self._wait(task_info, "clear")