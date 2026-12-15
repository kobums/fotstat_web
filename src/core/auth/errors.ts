import { ApiError } from "../api/client";

/** SignupLoginError 의 ApiError.code. */
export const SIGNUP_LOGIN_FAILED = "signup-login-failed";

/**
 * 가입(POST /api/user)은 됐지만 이어서 한 로그인(POST /api/jwt)이 실패했다.
 * 계정은 이미 있으므로 가입 화면에 머무르면 다시 눌러도 "email already in use" 만 나온다.
 * 가입 화면은 이 오류를 받으면 로그인 화면으로 안내한다. 원래 오류는 cause 에 남긴다.
 */
export class SignupLoginError extends ApiError {
  constructor(cause: unknown) {
    super(
      "가입은 완료됐습니다. 로그인해 주세요.",
      cause instanceof ApiError ? cause.status : 0,
      SIGNUP_LOGIN_FAILED,
    );
    this.name = "SignupLoginError";
    this.cause = cause;
  }
}
