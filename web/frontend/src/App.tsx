import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { api } from "./lib/api.js";
import Login from "./pages/Login.js";
import Dashboard from "./pages/Dashboard.js";
import Jobs from "./pages/Jobs.js";
import Apply from "./pages/Apply.js";
import Setup from "./pages/Setup.js";
import Outcome from "./pages/Outcome.js";
import Reset from "./pages/Reset.js";
import Interview from "./pages/Interview.js";
import Expand from "./pages/Expand.js";

type AuthState = "checking" | "authenticated" | "unauthenticated";

export default function App() {
  const [auth, setAuth] = useState<AuthState>("checking");

  useEffect(() => {
    api
      .me()
      .then((r) => setAuth(r.authenticated ? "authenticated" : "unauthenticated"))
      .catch(() => setAuth("unauthenticated"));
  }, []);

  if (auth === "checking") {
    return <div className="login-shell">Loading…</div>;
  }

  if (auth === "unauthenticated") {
    return <Login onLoggedIn={() => setAuth("authenticated")} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1>AI Job Search</h1>
        <nav>
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/jobs">Jobs</NavLink>
          <NavLink to="/apply">Apply</NavLink>
          <NavLink to="/outcome">Outcome</NavLink>
          <NavLink to="/setup">Setup</NavLink>
          <NavLink to="/reset">Reset</NavLink>
          <NavLink to="/interview">Interview</NavLink>
          <NavLink to="/expand">Expand</NavLink>
        </nav>
        <button
          style={{ marginTop: "1.5rem" }}
          onClick={() => api.logout().then(() => setAuth("unauthenticated"))}
        >
          Log out
        </button>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/outcome" element={<Outcome />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="/interview" element={<Interview />} />
          <Route path="/expand" element={<Expand />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
