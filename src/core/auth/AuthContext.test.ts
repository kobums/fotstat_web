import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server, API_BASE } from "../../test/server";
import { ApiError } from "../api/client";
import { AuthProvider, useAuth } from "./AuthContext";
import { SIGNUP_LOGIN_FAILED, SignupLoginError } from "./errors";

const USER = { id: 5, name: "새 사용자", email: "new@example.com" };

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider }).result;
}

describe("AuthProvider.register", () => {
  it("가입 응답에는 토큰이 없으므로 이어서 로그인해 세션을 만든다", async () => {
    const calls: string[] = [];
    let signupBody: unknown;
    let loginBody: unknown;
    server.use(
      // 실제 서버처럼 가입은 { code, id } 만 돌려준다
      http.post(`${API_BASE}/user`, async ({ request }) => {
        calls.push("signup");
        signupBody = await request.json();
        return HttpResponse.json({ code: "ok", id: USER.id });
      }),
      http.post(`${API_BASE}/jwt`, async ({ request }) => {
        calls.push("login");
        loginBody = await request.json();
        return HttpResponse.json({ code: "ok", token: "access-1", refresh: "refresh-1", user: USER });
      }),
    );
    const auth = renderAuth();

    await act(() => auth.current.register(USER.email, "secret-pw", USER.name));

    expect(calls).toEqual(["signup", "login"]);
    expect(signupBody).toEqual({ email: USER.email, password: "secret-pw", name: USER.name });
    expect(loginBody).toEqual({ email: USER.email, password: "secret-pw" });
    expect(auth.current.user).toEqual(USER);
    expect(localStorage.getItem("fotstat.token")).toBe("access-1");
    expect(localStorage.getItem("fotstat.refresh")).toBe("refresh-1");
    expect(JSON.parse(localStorage.getItem("fotstat.user") ?? "null")).toEqual(USER);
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

  it("가입은 됐는데 로그인만 실패하면 SignupLoginError 로 구분해 알린다", async () => {
    server.use(
      http.post(`${API_BASE}/user`, () => HttpResponse.json({ code: "ok", id: USER.id })),
      http.post(`${API_BASE}/jwt`, () => HttpResponse.json({ message: "boom" }, { status: 500 })),
    );
    const auth = renderAuth();

    const error = await auth.current.register(USER.email, "secret-pw", USER.name).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SignupLoginError);
    expect((error as SignupLoginError).code).toBe(SIGNUP_LOGIN_FAILED);
    expect((error as SignupLoginError).status).toBe(500);
    // 원래 오류(로그인 500)는 cause 에 남는다
    expect((error as SignupLoginError).cause).toBeInstanceOf(ApiError);
    expect(auth.current.user).toBeNull();
    expect(localStorage.getItem("fotstat.token")).toBeNull();
  });
});
