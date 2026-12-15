/**
 * 가입(POST /api/user)은 됐지만 이어서 한 로그인(POST /api/jwt)이 실패했을 때 ApiError.code.
 * 계정은 이미 있으므로 가입 화면에 머무르면 다시 눌러도 "email already in use" 만 나온다.
 * 가입 화면은 이 오류를 받으면 로그인 화면으로 안내한다.
 */
export const SIGNUP_LOGIN_FAILED = "signup-login-failed";

/** 로그인 화면으로 넘길 때 함께 보내는 router state. */
export interface LoginPageState {
  email?: string;
  notice?: string;
}
