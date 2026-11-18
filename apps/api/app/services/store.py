from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from threading import RLock

from app.core.config import API_ROOT, get_settings
from app.schemas.campaign import CampaignRun, CampaignSummary
from app.services.demo_campaigns import list_demo_history

_STORE_LOCK = RLock()


class CampaignStore:
    """Thread-safe local JSON repository for persisted CampaignRun records."""

    def __init__(self, storage_path: Path | str | None = None, *, max_items: int = 100) -> None:
        settings = get_settings()
        raw_path = Path(storage_path) if storage_path is not None else settings.campaign_store_path
        if not raw_path.is_absolute():
            raw_path = API_ROOT / raw_path
        self.storage_path = raw_path
        self.max_items = max_items

    def _read_records(self) -> list[dict[str, object]]:
        with _STORE_LOCK:
            if not self.storage_path.exists():
                return []
            try:
                raw_text = self.storage_path.read_text(encoding="utf-8")
                if not raw_text.strip():
                    return []
                payload = json.loads(raw_text)
                if isinstance(payload, dict) and isinstance(payload.get("campaigns"), list):
                    return [item for item in payload["campaigns"] if isinstance(item, dict)]
                if isinstance(payload, list):
                    return [item for item in payload if isinstance(item, dict)]
                return []
            except (OSError, json.JSONDecodeError):
                return []

    def _write_records(self, records: list[dict[str, object]]) -> None:
        with _STORE_LOCK:
            self.storage_path.parent.mkdir(parents=True, exist_ok=True)
            envelope = {
                "version": "0.2.0",
                "updated_at": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
                "campaigns": records[: self.max_items],
            }
            temp_path = self.storage_path.with_suffix(f"{self.storage_path.suffix}.tmp")
            temp_path.write_text(
                json.dumps(envelope, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            temp_path.replace(self.storage_path)

    def save(self, run: CampaignRun) -> CampaignRun:
        if not run.created_at:
            run.created_at = datetime.now(UTC).isoformat().replace("+00:00", "Z")
        with _STORE_LOCK:
            existing = self._read_records()
            deduped = [item for item in existing if item.get("campaign_id") != run.campaign_id]
            deduped.insert(0, run.model_dump(mode="json"))
            self._write_records(deduped)
        return run

    def get(self, campaign_id: str) -> CampaignRun | None:
        for item in self._read_records():
            if item.get("campaign_id") == campaign_id:
                return CampaignRun.model_validate(item)
        return None

    def list_runs(self, *, limit: int = 20) -> list[CampaignRun]:
        records = self._read_records()[: max(1, limit)]
        runs: list[CampaignRun] = []
        for item in records:
            try:
                runs.append(CampaignRun.model_validate(item))
            except Exception:
                continue
        return runs

    @staticmethod
    def to_summary(run: CampaignRun) -> CampaignSummary:
        raw_mix = run.runtime.get("channel_mix")
        if isinstance(raw_mix, list) and raw_mix:
            channel_mix = [str(ch) for ch in raw_mix]
        elif run.budget_plan and run.budget_plan.allocations:
            channel_mix = [s.label for s in run.budget_plan.allocations]
        else:
            channel_mix = list(run.brief.channels)

        readiness = run.analytics.readiness_score
        headline_metric = (
            f"就绪度 {readiness}/100 · 预估曝光 {run.analytics.projected_reach} · "
            f"ROAS {run.analytics.projected_roas}"
        )

        return CampaignSummary(
            campaign_id=run.campaign_id,
            title=run.title,
            brand_name=run.brief.brand_name,
            status=run.status,
            created_at=run.created_at or datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            budget_usd=run.brief.budget_usd,
            tone=run.brief.tone,
            readiness_score=readiness,
            channel_mix=channel_mix,
            headline_metric=headline_metric,
        )

    def list_summaries(
        self,
        *,
        limit: int = 20,
        include_demo: bool = False,
    ) -> list[CampaignSummary]:
        summaries = [self.to_summary(run) for run in self.list_runs(limit=limit)]
        if include_demo:
            existing_ids = {s.campaign_id for s in summaries}
            for demo in list_demo_history():
                if demo.campaign_id not in existing_ids and len(summaries) < limit:
                    summaries.append(demo)
        return summaries[: max(1, limit)]

    def delete(self, campaign_id: str) -> bool:
        with _STORE_LOCK:
            existing = self._read_records()
            filtered = [item for item in existing if item.get("campaign_id") != campaign_id]
            if len(filtered) == len(existing):
                return False
            self._write_records(filtered)
            return True

    def clear(self) -> None:
        with _STORE_LOCK:
            if self.storage_path.exists():
                self.storage_path.unlink()


async def get_campaign_store() -> CampaignStore:
    return CampaignStore()
