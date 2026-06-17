import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "../lib/api";
import { t } from "../lib/strings";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login.mutateAsync({ email, password });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.login.error);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface border border-border">
          <Ring />
        </div>
        <h1 className="text-2xl font-extrabold">{t.appName}</h1>
        <p className="mt-1 text-sm text-muted">{t.tagline}</p>
      </div>

      <form onSubmit={onSubmit} className="card space-y-4 p-6 animate-in">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted">{t.common.email}</label>
          <input
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-muted">{t.common.password}</label>
          <input
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>
        {error && <p className="text-sm text-fat">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={login.isPending}>
          {login.isPending ? t.login.signingIn : t.login.signIn}
        </button>
      </form>
    </div>
  );
}

function Ring() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" className="-rotate-90">
      <circle cx="18" cy="18" r="14" fill="none" stroke="#262b35" strokeWidth="5" />
      <circle
        cx="18"
        cy="18"
        r="14"
        fill="none"
        stroke="#c2f04a"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={2 * Math.PI * 14}
        strokeDashoffset={2 * Math.PI * 14 * 0.25}
      />
    </svg>
  );
}
