import {
  ApiError,
  authApi,
  bountyApi,
  buildQueryString,
  isBackendConfigured,
  metricsApi,
  profileApi,
} from "./api";

describe("Bounty Board API client", () => {
  const originalEnv = process.env.REACT_APP_API_URL;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    global.fetch = jest.fn();
  });

  afterEach(() => {
    process.env.REACT_APP_API_URL = originalEnv;
    jest.resetAllMocks();
  });

  test("reports standalone mode when REACT_APP_API_URL is unset", () => {
    delete process.env.REACT_APP_API_URL;
    expect(isBackendConfigured()).toBe(false);
  });

  test("serializes bounty filter arrays cleanly", () => {
    const qs = buildQueryString({
      q: "nestjs",
      languages: ["TypeScript", "Python"],
      minReward: 500,
      empty: "",
    });
    expect(qs).toBe("?q=nestjs&languages=TypeScript&languages=Python&minReward=500");
  });

  test("calls POST /auth/login and parses JWT response", async () => {
    process.env.REACT_APP_API_URL = "http://localhost:3000/";
    global.fetch.mockResolvedValueOnce({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ access_token: "jwt-abc-123" }),
    });

    const data = await authApi.login("alex@example.com", "password123");
    expect(data).toEqual({ access_token: "jwt-abc-123" });
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:3000/auth/login",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "Content-Type": "application/json" }),
      })
    );
  });

  test("attaches Bearer JWT token on protected bounty and profile calls", async () => {
    process.env.REACT_APP_API_URL = "http://localhost:3000";
    localStorage.setItem("token", "real-jwt-token");
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ ok: true }),
    });

    await bountyApi.apply(42);
    expect(global.fetch).toHaveBeenCalledWith(
      "http://localhost:3000/bounties/42/apply",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer real-jwt-token" }),
      })
    );

    await profileApi.updatePersonal({ firstName: "Alex" });
    expect(global.fetch).toHaveBeenLastCalledWith(
      "http://localhost:3000/profile/personal",
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({ Authorization: "Bearer real-jwt-token" }),
      })
    );
  });

  test("surfaces structured ApiError on HTTP 401 from backend", async () => {
    process.env.REACT_APP_API_URL = "http://localhost:3000";
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: { get: () => "application/json" },
      json: async () => ({ message: "Invalid credentials." }),
    });

    await expect(metricsApi.landingStats()).rejects.toThrow(ApiError);
  });
});
