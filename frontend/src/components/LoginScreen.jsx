import { useState } from "react";
import { motion } from "framer-motion";
import { Command, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { Button } from "./ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/Card";

const MotionDiv = motion.div;

const field =
  "w-full rounded-xl border border-[var(--c-input-border)] bg-[color-mix(in_srgb,var(--c-input-bg)_90%,transparent)] px-3.5 py-2.5 text-sm text-[var(--c-input-text)] outline-none placeholder:text-[var(--c-text-muted)] transition-all focus:border-[var(--c-focus)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--c-focus)_24%,transparent)]";

export default function LoginScreen({ onLogin, authError, onClearAuthError }) {
  const { theme, toggleTheme } = useTheme();
  const [form, setForm] = useState({ username: "manager", password: "manager123" });

  const submit = async (e) => {
    e.preventDefault();
    onClearAuthError();
    await onLogin(form);
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--c-bg)] p-4 sm:p-6">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--c-accent)_24%,transparent),transparent_64%)] blur-3xl" />
        <div className="absolute left-[-8rem] top-[-6rem] h-72 w-72 rounded-full bg-[color-mix(in_srgb,var(--c-accent-2)_18%,transparent)] blur-3xl" />
        <div className="absolute bottom-[-8rem] right-[-8rem] h-72 w-72 rounded-full bg-[color-mix(in_srgb,var(--c-accent-3)_18%,transparent)] blur-3xl" />
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text-muted)] transition-colors hover:border-[var(--c-text)] hover:text-[var(--c-text)]"
        title={theme === "dark" ? "Light theme" : "Dark theme"}
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      >
        {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
      </button>
      <MotionDiv
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-md"
      >
        <Card className="overflow-hidden border-[var(--c-border)] bg-[color-mix(in_srgb,var(--c-card)_93%,transparent)] shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
          <div className="h-1.5 w-full bg-[linear-gradient(90deg,var(--c-accent),var(--c-accent-2),var(--c-accent-3))]" />
          <CardHeader className="space-y-4 pb-4">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-1 text-[11px] font-medium text-[var(--c-text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--c-accent)]" aria-hidden />
              Secure optical workspace
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--c-accent),var(--c-accent-2))] shadow-[0_10px_24px_color-mix(in_srgb,var(--c-accent)_34%,transparent)]">
                <Command className="h-5 w-5 text-white" aria-hidden />
              </div>
              <div>
                <CardTitle className="text-2xl tracking-tight text-[var(--c-text)]">Optical ERP</CardTitle>
                <CardDescription className="mt-1 text-sm">Sign in to manage stores, inventory, POS, and reservations.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={submit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="username" className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--c-text-muted)]">
                  Username
                </label>
                <input
                  id="username"
                  className={field}
                  placeholder="Enter username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--c-text-muted)]">
                  Password
                </label>
              <input
                id="password"
                className={field}
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              </div>
              {authError && <p className="rounded-xl border border-red-800/50 bg-red-950/40 p-3 text-sm text-red-200">{authError}</p>}
              <Button type="submit" className="mt-1 h-10 w-full rounded-xl text-sm font-semibold" variant="default">
                Sign in
              </Button>
            </form>
            <div className="grid gap-2 sm:grid-cols-2">
              <p className="rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-2.5 text-xs text-[var(--c-text-muted)]">
                Demo: <span className="font-medium text-[var(--c-text)]">manager</span> / <span className="font-medium text-[var(--c-text)]">manager123</span>
              </p>
              <p className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--c-border)] bg-[var(--c-card-inner)] px-3 py-2.5 text-xs text-[var(--c-text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
                Protected session login
              </p>
            </div>
          </CardContent>
        </Card>
      </MotionDiv>
    </div>
  );
}
