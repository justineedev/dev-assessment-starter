import React, { useState } from "react";
import { AuthUser, login } from "../api/client";

export function LoginPage({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState("manager@example.com");
  const [password, setPassword] = useState("password");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      onLogin(await login(email, password));
    } catch {
      setError("Login failed");
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <h1 className="h3 mb-3">Assessment Starter</h1>
      <form onSubmit={submit} className="card card-body">
        {error && <div className="alert alert-danger">{error}</div>}
        <label className="form-label">Email</label>
        <input className="form-control mb-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="form-label">Password</label>
        <input
          className="form-control mb-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn btn-primary">Login</button>
        <p className="text-muted small mt-3 mb-0">
          Try manager@example.com or inspector@example.com. Password: password.
        </p>
      </form>
    </div>
  );
}
