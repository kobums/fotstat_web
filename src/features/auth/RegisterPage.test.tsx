import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server, API_BASE } from "../../test/server";
import { renderApp } from "../../test/render";

const NOTICE = "가입은 완료됐습니다. 이메일과 비밀번호로 로그인해 주세요.";

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("이름"), "새 사용자");
  await user.type(screen.getByLabelText("이메일"), "new@example.com");
  await user.type(screen.getByLabelText("비밀번호"), "secret-pw");
  await user.click(screen.getByRole("button", { name: "가입하기" }));
}

describe("RegisterPage", () => {
  it("가입은 됐는데 로그인만 실패하면 이메일을 채운 로그인 화면으로 안내한다", async () => {
    server.use(
      http.post(`${API_BASE}/user`, () => HttpResponse.json({ code: "ok", id: 5 })),
      http.post(`${API_BASE}/jwt`, () => HttpResponse.json({ message: "boom" }, { status: 500 })),
    );
    const { router } = renderApp(["/register"]);
    const user = userEvent.setup();

    await fillAndSubmit(user);

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(screen.getByLabelText("이메일")).toHaveValue("new@example.com");

    // 다시 로그인하다 실패하면 안내 대신 오류를 보여 준다
    server.use(
      http.post(`${API_BASE}/jwt`, () =>
        HttpResponse.json({ code: "error", message: "wrong password" }),
      ),
    );
    await user.type(screen.getByLabelText("비밀번호"), "wrong-pw");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(await screen.findByText("wrong password")).toBeInTheDocument();
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
  });

  it("가입이 거절되면 가입 화면에 이유를 보여 준다", async () => {
    server.use(
      http.post(`${API_BASE}/user`, () =>
        HttpResponse.json({ code: "error", message: "email already in use" }),
      ),
    );
    const { router } = renderApp(["/register"]);
    const user = userEvent.setup();

    await fillAndSubmit(user);

    expect(await screen.findByText("email already in use")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/register");
  });
});
