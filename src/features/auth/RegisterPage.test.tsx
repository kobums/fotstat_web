import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server, API_BASE } from "../../test/server";
import { makeTestQueryClient } from "../../test/renderHook";
import { ThemeProvider } from "../../core/theme/ThemeContext";
import { AuthProvider } from "../../core/auth/AuthContext";
import { routes } from "../../routes";

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={makeTestQueryClient()}>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return router;
}

describe("RegisterPage", () => {
  it("가입은 됐는데 로그인만 실패하면 이메일을 채운 로그인 화면으로 안내한다", async () => {
    server.use(
      http.post(`${API_BASE}/user`, () => HttpResponse.json({ code: "ok", id: 5 })),
      http.post(`${API_BASE}/jwt`, () => HttpResponse.json({ message: "boom" }, { status: 500 })),
    );
    const router = renderAt("/register");
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("이름"), "새 사용자");
    await user.type(screen.getByLabelText("이메일"), " new@example.com ");
    await user.type(screen.getByLabelText("비밀번호"), "secret-pw");
    await user.click(screen.getByRole("button", { name: "가입하기" }));

    expect(await screen.findByText("가입은 완료됐습니다. 로그인해 주세요.")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(screen.getByLabelText("이메일")).toHaveValue("new@example.com");
  });

  it("가입이 거절되면 가입 화면에 이유를 보여 준다", async () => {
    server.use(
      http.post(`${API_BASE}/user`, () =>
        HttpResponse.json({ code: "error", message: "email already in use" }),
      ),
    );
    const router = renderAt("/register");
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("이름"), "새 사용자");
    await user.type(screen.getByLabelText("이메일"), "new@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret-pw");
    await user.click(screen.getByRole("button", { name: "가입하기" }));

    expect(await screen.findByText("email already in use")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/register");
  });
});
