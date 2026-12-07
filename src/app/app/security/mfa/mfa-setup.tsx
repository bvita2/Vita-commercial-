"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** TOTP enrollment/verification using Supabase Auth MFA. */
export function MfaSetup() {
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (verified) return setFactorId(verified.id);
      const { data: enrolled, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Vita ${Date.now()}` });
      if (error) return setMsg(error.message);
      setFactorId(enrolled.id);
      setQr(enrolled.totp.qr_code);
    })();
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) return setMsg("That code didn't work. Try the current code from your app.");
    window.location.href = "/app";
  }

  return (
    <form onSubmit={verify} className="mt-5 space-y-4">
      {qr && (
        <div>
          <p className="text-sm">Scan with Google Authenticator, 1Password, Authy or similar:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="Authenticator QR code" className="mt-2 h-44 w-44 border border-stone-200" />
        </div>
      )}
      <label className="label" htmlFor="code">6-digit code</label>
      <input id="code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} className="field" required />
      {msg && <p role="alert" className="text-sm text-bad">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy || !factorId}>Verify</button>
    </form>
  );
}
