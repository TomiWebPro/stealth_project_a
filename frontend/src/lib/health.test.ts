import { describe, expect, it } from "vitest";

import { APP_VERSION, deriveHealth, deriveVersion } from "./health";
import { API_VERSION } from "../types/common";

describe("health probe derivation", () => {
  it("mirrors the backend build identifier", () => {
    expect(APP_VERSION).toBe("0.2.0");
  });

  it("derives a 200-status liveness payload with the build version", () => {
    expect(deriveHealth()).toEqual({ status: "ok", version: "0.2.0" });
  });

  it("derives the API contract version and build identifier", () => {
    expect(deriveVersion()).toEqual({ api_version: API_VERSION, build: APP_VERSION });
    expect(deriveVersion().api_version).toBe("v1");
  });

  it("keeps the two probes on the same build identifier", () => {
    expect(deriveHealth().version).toBe(deriveVersion().build);
  });
});
