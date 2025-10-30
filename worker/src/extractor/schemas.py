from typing import Optional

from pydantic import BaseModel, HttpUrl


class DryRunRequest(BaseModel):
    url: HttpUrl
    save_snapshot: Optional[bool] = False


class PriceResult(BaseModel):
    value: int
    currency: str
    raw: str


class DryRunResponse(BaseModel):
    domain: str
    price: Optional[PriceResult]
    availability: Optional[str]
    selectors_used: dict
    selectors_source: str
    llm_confidence: float
    snapshot_id: Optional[str] = None
