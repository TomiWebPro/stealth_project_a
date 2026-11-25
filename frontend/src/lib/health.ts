/**
 * Shared projections for the authoritative health/version probes.
 *
 * The backend serves `GET /health` and `GET /version` from its config and store
 * ping (`backend/app/routers/health.py`). Mock mode mirrors those wire payloads
 * so both transports stay at parity; no screen has to know which mode is live.
 */

import type { HealthResponse, VersionResponse } from "../types";
import { API_VERSION } from "../types/common";

/** Mirrors `backend/app/config.py:APP_VERSION` (the shipped build identifier). */
export const APP_VERSION = "0.2.0";

/** Liveness payload: always 200 from the router, so callers gate on `status`. */
export function deriveHealth(): HealthResponse {
  return { status: "ok", version: APP_VERSION };
}

/** API contract version plus the same build identifier the health probe reports. */
export function deriveVersion(): VersionResponse {
  return { api_version: API_VERSION, build: APP_VERSION };
}
