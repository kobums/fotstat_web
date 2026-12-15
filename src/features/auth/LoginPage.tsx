import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/Button/Button";
import TextField from "../../components/TextField/TextField";
import { useAuth } from "../../core/auth/AuthContext";
import { errorMessage } from "../../lib/notifyError";
import AuthScreen from "./AuthScreen";
import LegalNotice from "./LegalNotice";
import type { LoginPageState } from "./loginState";
import styles from "./auth.module.css";

const NOTICES: Record<NonNullable<LoginPageState["reason"]>, string> = {
  signupLoginFailed: "가입은 완료됐습니다. 이메일과 비밀번호로 로그인해 주세요.",
};

export default function LoginPage() {
  const { loginEmail, loginGuest } = useAuth();
  const navigate = useNavigate();
  // 가입은 됐는데 이어진 로그인만 실패해 가입 화면에서 넘어온 경우: 이메일을 채우고 안내를 보여 준다.
  const loginState = (useLocation().state ?? {}) as LoginPageState;
  const notice = loginState.reason ? NOTICES[loginState.reason] : null;
  const [email, setEmail] = useState(loginState.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"email" | "guest" | null>(null);

  async function run(action: () => Promise<void>, kind: "email" | "guest") {
    setError(null);
    setPending(kind);
    try {
      await action();
      navigate("/myteam", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "로그인에 실패했습니다."));
    } finally {
      setPending(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(() => loginEmail(email.trim(), password), "email");
  }

  return (
    <AuthScreen
      brandMark="fotstat"
      brandSub="팀 경기 기록·통계"
      footer={
        <>
          계정이 없으신가요? <Link to="/register">회원가입</Link>
        </>
      }
    >
      <form className={styles.form} onSubmit={onSubmit}>
        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextField
          label="비밀번호"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {notice && !error && !pending && <div className={styles.formNotice}>{notice}</div>}
        {error && <div className={styles.formError}>{error}</div>}
        <Button type="submit" loading={pending === "email"}>
          로그인
        </Button>
      </form>

      <div className={styles.divider}>또는</div>

      <Button
        variant="secondary"
        loading={pending === "guest"}
        onClick={() => run(loginGuest, "guest")}
      >
        게스트로 시작하기
      </Button>

      <Button variant="ghost" disabled fullWidth>
         Apple로 로그인 (준비 중)
      </Button>
      <div className={styles.appleNote}>
        Apple 로그인은 백엔드 Service ID 설정 후 제공됩니다.
      </div>

      <LegalNotice />
    </AuthScreen>
  );
}
