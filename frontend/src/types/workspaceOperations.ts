/**
 * Authoritative workspace operation-board contracts.
 * Mirrors backend/app/schemas/workspace_operations.py — do not change one side without the other.
 * streaming/provider_id narrow rows, total and breakdowns together.
 */

import type { Timestamp } from "./common";
import type {
  OperationOverviewCounts,
  OperationProviderBinding,
} from "./operationOverview";
import type { OperationTypeCount } from "./operationStats";

/** One catalog operation in the workspace board, derived authoritatively. */
export interface WorkspaceOperationRow {
  operation_id: string;
  title: string;
  description?: string | null;
  schema_version: string;
  input_types?: string[];
  output_types?: string[];
  setting_keys?: string[];
  streaming: boolean;
  provider_ids?: string[];
  provider_bindings?: OperationProviderBinding[];
  counts: OperationOverviewCounts;
}

/** A bounded, deterministic page of authoritative per-operation snapshots. */
export interface WorkspaceOperationBoard {
  operations?: WorkspaceOperationRow[];
  total: number;
  by_output_type?: OperationTypeCount[];
  by_input_type?: OperationTypeCount[];
  generated_at: Timestamp;
}
