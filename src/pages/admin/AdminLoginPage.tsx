import { useState } from "react";
import type {FormEvent} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginAdmin, saveAdminLogin } from "../../api/adminApi";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await loginAdmin(username, password);
      saveAdminLogin(response);

      const from = (location.state as { from?: string } | null)?.from || "/admin";
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="er-page er-admin-login-page">
      <section className="er-admin-login-card">
        <span className="er-kicker">ADMIN ONLY</span>
        <h1 className="er-title">관리자 로그인</h1>
        <p className="er-subtitle">
          데이터 동기화, 이미지 업로드, 수동 마스터 데이터 관리를 위한 페이지입니다.
        </p>

        <form className="er-admin-form" onSubmit={handleSubmit}>
          <label>
            <span>아이디</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="admin"
            />
          </label>

          <label>
            <span>비밀번호</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="비밀번호"
            />
          </label>

          {error && <div className="er-admin-alert error">{error}</div>}

          <button className="er-button" disabled={loading || !username || !password}>
            {loading ? "로그인 중..." : "로그인"}
          </button>
        </form>
      </section>
    </div>
  );
}
