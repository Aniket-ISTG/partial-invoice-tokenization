import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";

function Login() {

  const navigate = useNavigate();
  const passwordRef = useRef(null);   

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleLogin(e) {
    e.preventDefault();

    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }

    setError("");
    navigate("/type");
  }

  function handleEmailEnter(e) {   
    if (e.key === "Enter") {
      e.preventDefault();
      passwordRef.current.focus();
    }
  }
  

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card as="form" onSubmit={handleLogin} className="w-full max-w-[460px] p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-white/6 grid place-items-center border border-white/10">
            <span className="text-[var(--accent)] font-black">nr</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Sign in</h2>
          <p className="mt-1 text-sm text-slate-300/80">
            Continue to the invoice tokenization marketplace.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Email
            </label>
            <Input
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleEmailEnter}
              autoComplete="email"
              className="text-[15px]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Password
            </label>
            <Input
              ref={passwordRef}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="text-[15px]"
            />
          </div>

          {error && (
            <Alert variant="danger" title="Sign-in failed">
              {error}
            </Alert>
          )}

          <Button
            type="submit"
            disabled={!email || !password}
            className="w-full py-3 rounded-2xl"
          >
            Sign in
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default Login;