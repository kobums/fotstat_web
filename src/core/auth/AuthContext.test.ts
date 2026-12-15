import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server, API_BASE } from "../../test/server";
import { AuthProvider, useAuth } from "./AuthContext";

const USER = { id: 5, name: "새 사용자", email: "new@example.com" };

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider }).result;
}

describe("AuthProvider.register", () => {
  it("가입 응답에는 토큰이 없으므로 이어서 로그인해 세션을 만든다", async () => {
    const calls: string[] = [];
    server.use(
      // 실제 서버처럼 가입은 { code, id } 만 돌려준다
      http.post(`${API_BASE}/user`, () => {
        calls.push("signup");
        return HttpResponse.json({ code: "ok", id: USER.id });
      }),
      http.post(`${API_BASE}/jwt`, async ({ request }) => {
        calls.push("login");
        const body = (await request.json()) as { email: string; password: string };
        expect(body).toEqual({ email: USER.email, password: "secret-pw" });
        return HttpResponse.json({ code: "ok", token: "access-1", refresh: "refresh-1", user: USER });
      }),
    );
    const auth = renderAuth();

    await act(() => auth.current.register(USER.email, "secret-pw", USER.name));

    expect(calls).toEqual(["signup", "login"]);
    expect(auth.current.user).toEqual(USER);
    expect(localStorage.getItem("fotstat.token")).toBe("access-1");
    expect(localStorage.getItem("fotstat.refresh")).toBe("refresh-1");
  });

  it("가입이 거절되면 그 이유로 실패하고 로그인하지 않는다", async () => {
    let loginCalled = false;
    server.use(
      http.post(`${API_BASE}/user`, () =>
        HttpResponse.json({ code: "error", message: "email already in use" }),
      ),
      http.post(`${API_BASE}/jwt`, () => {
        loginCalled = true;
        return HttpResponse.json({ code: "ok", token: "x", user: USER });
      }),
    );
    const auth = renderAuth();

    await expect(auth.current.register(USER.email, "secret-pw", USER.name)).rejects.toThrow("email already in use");
    expect(loginCalled).toBe(false);
    expect(auth.current.user).toBeNull();
    expect(localStorage.getItem("fotstat.token")).toBeNull();
  });
});
