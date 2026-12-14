"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";

export default function SandboxSignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await signIn("sandbox", {
      email,
      password,
      redirect: false,
      redirectTo: "/sandbox",
    });
    setBusy(false);
    if (result?.error) {
      setError("The sandbox credentials are invalid, expired, or no longer active.");
      return;
    }
    window.location.assign("/sandbox");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-5 py-12">
      <section className="w-full rounded-2xl bg-white p-7 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">ANERP preview</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">Sandbox sign in</h1>
        <p className="mt-2 text-sm text-slate-600">Use the temporary credentials issued for your organization preview.</p>
        <form className="mt-7 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Initial password
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
          <button disabled={busy} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 font-medium text-white disabled:opacity-50">
            {busy ? "Checking preview session…" : "Continue to sandbox"}
          </button>
        </form>
      </section>
    </main>
  );
}
