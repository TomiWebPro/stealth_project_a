import { describe, expect, it } from "vitest";
import type { ExportRow } from "../../lib/exports";
import {
  assetTypeLabel,
  exportDisplayRows,
  exportReadyCount,
  exportSummaryLabel,
  hasExportRows,
  shortAssetId,
  targetSourceLabel,
  targetStatusLabel,
  targetTone,
} from "./exportHelpers";

function row(
  assetId: string,
  overrides: Partial<ExportRow> = {},
  sourceExists = true,
  ready = true,
): ExportRow {
  return {
    asset_id: assetId,
    asset_name: `Asset ${assetId}`,
    asset_type: "image",
    source_key: `p/Publish/${assetId}_v002.png`,
    targets: [
      {
        target: "unreal",
        label: "Unreal Engine",
        path: `Content/Studio/p/Image/${assetId}_v2`,
        ready,
        source_exists: sourceExists,
      },
      {
        target: "blender",
        label: "Blender",
        path: `//exports/p/Image/${assetId}_v2`,
        ready: false,
        source_exists: sourceExists,
      },
    ],
    ...overrides,
  };
}

describe("export display helpers", () => {
  it("labels short ids, asset types and empty values safely", () => {
    expect(shortAssetId("12345678-aaaa-bbbb")).toBe("12345678…");
    expect(shortAssetId("abc")).toBe("abc");
    expect(shortAssetId("")).toBe("—");
    expect(assetTypeLabel("splat")).toBe("Splat");
    expect(assetTypeLabel("")).toBe("asset");
  });

  it("derives target status and tone from compatibility and source presence", () => {
    expect(targetStatusLabel(true, true)).toBe("ready");
    expect(targetStatusLabel(true, false)).toBe("missing source");
    expect(targetStatusLabel(false, true)).toBe("unsupported");
    expect(targetTone(true, true)).toBe("success");
    expect(targetTone(true, false)).toBe("warning");
    expect(targetTone(false, true)).toBe("neutral");
    expect(targetSourceLabel(true)).toBe("source present");
    expect(targetSourceLabel(false)).toBe("source missing");
  });

  it("derives all display fields for populated rows", () => {
    const rows = exportDisplayRows([row("a1")], "all");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.assetIdLabel).toBe("a1");
    expect(rows[0]?.assetTypeLabel).toBe("Image");
    expect(rows[0]?.readyCount).toBe(1);
    expect(rows[0]?.targets[0]?.statusLabel).toBe("ready");
    expect(rows[0]?.targets[1]?.statusLabel).toBe("unsupported");
  });

  it("filters targets without dropping the row", () => {
    const all = exportDisplayRows([row("a1")], "all");
    const unreal = exportDisplayRows([row("a1")], "unreal");
    const blender = exportDisplayRows([row("a1")], "blender");
    expect(all[0]?.targets).toHaveLength(2);
    expect(unreal[0]?.targets.map((target) => target.target)).toEqual(["unreal"]);
    expect(blender[0]?.targets[0]?.statusLabel).toBe("unsupported");
  });

  it("counts only ready targets whose published bytes are present", () => {
    expect(exportReadyCount([row("a1"), row("a2", {}, true, true)])).toBe(2);
    expect(exportReadyCount([row("a1", {}, false, true)])).toBe(0);
  });

  it("summarises empty and populated sets", () => {
    expect(exportSummaryLabel(undefined)).toBe("No published assets to export");
    expect(exportSummaryLabel([])).toBe("No published assets to export");
    expect(exportSummaryLabel([row("a1")])).toBe("1 published asset · unreal");
    expect(exportSummaryLabel([row("a1"), row("a2")])).toBe("2 published assets · unreal");
    expect(exportSummaryLabel([row("a1", {}, false, true)])).toBe(
      "1 published asset · no ready targets",
    );
  });

  it("detects empty and missing datasets", () => {
    expect(hasExportRows(undefined)).toBe(false);
    expect(hasExportRows([])).toBe(false);
    expect(hasExportRows([row("a1")])).toBe(true);
    expect(exportDisplayRows(undefined, "all")).toEqual([]);
  });
});
