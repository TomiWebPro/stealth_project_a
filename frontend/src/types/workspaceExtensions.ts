/**
 * Authoritative workspace extension-board contracts.
 * Mirrors backend/app/schemas/workspace_extensions.py — do not change one side without the other.
 */

import type { Timestamp, Uuid } from "./common";
import type { ExtensionStatus, ExtensionType } from "./provider";
import type { ExtensionOverviewCounts } from "./extensionOverview";
import type { ExtensionStatusCount, ExtensionTypeCount } from "./extensionStats";

/** One installed extension in the workspace board, derived from authoritative stores. */
export interface WorkspaceExtensionRow {
  extension_id: Uuid;
  manifest_id: string;
  name: string;
  version: string;
  publisher: string;
  type: ExtensionType;
  status: ExtensionStatus;
  signed: boolean;
  verified: boolean;
  installed_at: Timestamp;
  counts: ExtensionOverviewCounts;
}

/** A bounded, newest-first page of authoritative per-extension snapshots. */
export interface WorkspaceExtensionBoard {
  extensions?: WorkspaceExtensionRow[];
  total: number;
  by_status?: ExtensionStatusCount[];
  by_type?: ExtensionTypeCount[];
  generated_at: Timestamp;
}
