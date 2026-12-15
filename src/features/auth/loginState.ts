/**
 * 로그인 화면(/login)으로 넘길 때 함께 보내는 router state.
 * - from: 로그인이 필요한 화면에서 넘어왔을 때 그 경로(RequireAuth)
 * - email: 이메일 칸에 미리 채울 값
 * - reason: 안내를 보여 줄 이유. 문구는 LoginPage 가 정한다.
 */
export interface LoginPageState {
  from?: string;
  email?: string;
  reason?: "signupLoginFailed";
}
