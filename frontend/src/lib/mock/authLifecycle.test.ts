import { afterEach, describe, expect, it, vi } from "vitest";

import { CURRENT_USER, ORGANIZATIONS } from "./data";
import {
  clearMockFailures,
  fetchCurrentUser,
  fetchOrganizations,
  fetchSession,
  login,
  logout,
  refreshSession,
  resetMockAuth,
  setMockFailure,
} from "./mockApi";

const password = "studio-dev";

afterEach(() => {
  vi.useRealTimers();
  resetMockAuth();
  clearMockFailures();
});

describe("mock auth lifecycle (C726 follow-up)", () => {
  it("exposes the deterministic signed-in session, user and organizations", async () => {
    const session = await fetchSession();

    expect(session.user).toEqual(CURRENT_USER);
    expect(session.tokens).toMatchObject({ token_type: "bearer", expires_in: 3_600 });
    expect(session.tokens.access_token).toBe("mock-access-1");
    expect(session.tokens.refresh_token).toBe("mock-refresh-1");
    await expect(fetchCurrentUser()).resolves.toEqual(CURRENT_USER);
    await expect(fetchOrganizations()).resolves.toEqual(ORGANIZATIONS);
  });

  it("logs in with dev-local credentials and mirrors invalid input states", async () => {
    const first = await login({ email: CURRENT_USER.email, password });
    const second = await login({ email: CURRENT_USER.email, password });

    expect(first.user).toEqual(CURRENT_USER);
    expect(second.tokens.access_token).not.toBe(first.tokens.access_token);
    expect(second.tokens.refresh_token).not.toBe(first.tokens.refresh_token);
    await expect(
      login({ email: CURRENT_USER.email, password: "wrong-password" }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_credentials" });
    await expect(
      login({ email: "missing@studio.local", password }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_credentials" });
    await expect(login({ email: "", password })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("rotates both tokens once and rejects replay of the old refresh token", async () => {
    const initial = await fetchSession();
    const rotated = await refreshSession({
      refresh_token: initial.tokens.refresh_token,
    });

    expect(rotated.access_token).not.toBe(initial.tokens.access_token);
    expect(rotated.refresh_token).not.toBe(initial.tokens.refresh_token);
    await expect(
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_refresh_token" });
    await expect(fetchSession()).resolves.toMatchObject({ tokens: rotated });
    await expect(refreshSession({ refresh_token: "" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("allows exactly one winner when a refresh token is replayed concurrently", async () => {
    const initial = await fetchSession();
    const results = await Promise.allSettled([
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find((result) => result.status === "rejected")).toMatchObject({
      status: "rejected",
      reason: { status: 401, code: "invalid_refresh_token" },
    });
  });

  it("revokes the current pair on logout and recovers through a fresh login", async () => {
    const initial = await fetchSession();
    await expect(logout()).resolves.toBeUndefined();

    await expect(fetchSession()).rejects.toMatchObject({ status: 401, code: "invalid_token" });
    await expect(fetchCurrentUser()).rejects.toMatchObject({ status: 401, code: "invalid_token" });
    await expect(
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_refresh_token" });
    // The backend organization list is public, so logout does not revoke it.
    await expect(fetchOrganizations()).resolves.toEqual(ORGANIZATIONS);

    await expect(login({ email: CURRENT_USER.email, password })).resolves.toMatchObject({
      user: CURRENT_USER,
    });
    await expect(fetchSession()).resolves.toMatchObject({ user: CURRENT_USER });
  });

  it("keeps other sessions alive when the active session logs out", async () => {
    const first = await login({ email: CURRENT_USER.email, password });
    const second = await login({ email: CURRENT_USER.email, password });

    await logout();

    await expect(
      refreshSession({ refresh_token: first.tokens.refresh_token }),
    ).resolves.toMatchObject({ token_type: "bearer" });
    await expect(
      refreshSession({ refresh_token: second.tokens.refresh_token }),
    ).rejects.toMatchObject({ status: 401, code: "invalid_refresh_token" });
    await expect(fetchSession()).rejects.toMatchObject({ status: 401, code: "invalid_token" });
  });

  it("fails every auth lifecycle operation without mutating state, then recovers", async () => {
    const initial = await fetchSession();
    setMockFailure("auth");

    await expect(fetchSession()).rejects.toMatchObject({ status: 503, code: "mock_failure" });
    await expect(login({ email: CURRENT_USER.email, password })).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
    ).rejects.toMatchObject({ status: 503, code: "mock_failure" });
    await expect(logout()).rejects.toMatchObject({ status: 503, code: "mock_failure" });

    clearMockFailures();
    await expect(fetchSession()).resolves.toEqual(initial);
  });

  it("mirrors expired access and refresh token errors", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    resetMockAuth();
    const pending = fetchSession();
    await vi.runAllTimersAsync();
    const initial = await pending;

    vi.setSystemTime(new Date("2026-01-01T01:00:00.000Z"));
    await expect(fetchSession()).rejects.toMatchObject({ status: 401, code: "token_expired" });
    await expect(logout()).rejects.toMatchObject({ status: 401, code: "token_expired" });

    vi.setSystemTime(new Date("2026-01-31T00:00:00.000Z"));
    await expect(
      refreshSession({ refresh_token: initial.tokens.refresh_token }),
    ).rejects.toMatchObject({ status: 401, code: "token_expired" });
  });
});
