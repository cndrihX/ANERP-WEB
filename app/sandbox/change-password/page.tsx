"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function SandboxChangePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/sandbox/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, password_confirmation: confirmation }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(String(result.error || result.message || "Password update failed."));
        setBusy(false);
        return;
      }
      router.replace("/sandbox");
      router.refresh();
    } catch {
      setError("Could not update the password. Check the connection and try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-5 py-12">
      <section className="w-full rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">ANERP preview security</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">Set a new password</h1>
        <p className="mt-2 text-sm text-slate-600">Your temporary password must be replaced before entering the preview workspace.</p>
        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            New password
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" type="password" minLength={12} autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Confirm password
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" type="password" minLength={12} autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} />
          </label>
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
          <button disabled={busy} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 font-medium text-white disabled:opacity-50">
            {busy ? "Updating password…" : "Save password"}
          </button>
        </form>
      </section>
    </main>
  );
}
