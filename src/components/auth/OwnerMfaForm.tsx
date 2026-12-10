"use client";

import { Loader2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { getLoginNextPath } from "@/lib/auth/login-next";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { AUTH_ACTION_CLASS, AUTH_ERROR_CLASS, AUTH_INPUT_CLASS, AUTH_LABEL_CLASS } from "./form-styles";
import { OtpCodeInput } from "./OtpCodeInput";

export type AuthenticatorOption = { id: string; name: string };

const FACTOR_NAME = "r4-blog";

export function OwnerMfaForm({ factors, nextPath }: {
  factors: AuthenticatorOption[];
  nextPath: string;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [enrollment, setEnrollment] = useState<{
    id: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const verifying = useRef(false);
  const factorId = enrollment?.id ?? (factors.find((factor) => factor.id === selectedId)?.id || factors[0]?.id);

  const startEnrollment = async () => {
    if (busy) return;
    setBusy(true);
    setError("");

    try {
      const { mfa } = createBrowserSupabaseClient().auth;
      const { data: existing, error: listError } = await mfa.listFactors();
      if (listError) throw listError;
      if (existing.totp.length) {
        window.location.reload();
        return;
      }

      // A refreshed setup page cannot recover its previous QR secret.
      // Replace only this blog's unfinished authenticator registrations.
      for (const factor of existing.all) {
        if (
          factor.factor_type !== "totp" ||
          factor.status !== "unverified" ||
          factor.friendly_name !== FACTOR_NAME
        ) continue;
        const { error: removeError } = await mfa.unenroll({ factorId: factor.id });
        if (removeError) throw removeError;
      }

      const { data, error: enrollError } = await mfa.enroll({
        factorType: "totp",
        friendlyName: FACTOR_NAME,
      });
      if (enrollError) throw enrollError;

      setEnrollment({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
    } catch {
      setError("인증 앱을 등록하지 못했습니다. Supabase의 인증 앱 설정을 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (candidate: string) => {
    if (!factorId || busy || verifying.current || !/^\d{6}$/.test(candidate)) return;
    verifying.current = true;
    setBusy(true);
    setError("");

    try {
      const { error: verificationError } = await createBrowserSupabaseClient().auth.mfa.challengeAndVerify({
        factorId,
        code: candidate,
      });
      if (verificationError) throw verificationError;

      setEnrollment(null);
      window.location.replace(getLoginNextPath(nextPath));
    } catch {
      setError("인증 코드를 확인하지 못했습니다. 인증 앱에 표시된 최신 코드로 다시 시도해 주세요.");
      setCode("");
      verifying.current = false;
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void verifyCode(code);
  };

  return (
    <form onSubmit={submit} aria-busy={busy} className="space-y-4">
      {enrollment ? (
        <div className="space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            인증 앱으로 QR 코드를 스캔한 뒤 생성된 코드를 입력하세요.
          </p>
          {/* The QR code is a local data URL returned by Supabase. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={enrollment.qrCode}
            alt="인증 앱 등록용 QR 코드"
            className="mx-auto size-36 rounded-xl bg-white p-2"
          />
          <details className="text-xs text-zinc-600 dark:text-zinc-400">
            <summary className="cursor-pointer">설정 키로 등록</summary>
            <input aria-label="인증 앱 설정 키" readOnly value={enrollment.secret} className={cn(AUTH_INPUT_CLASS, "font-mono")} />
          </details>
        </div>
      ) : !factorId && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          첫 로그인에서는 인증 앱을 등록해 주세요.
        </p>
      )}

      {factors.length > 1 && (
        <label className={AUTH_LABEL_CLASS}>
          인증 앱
          <select
            className={AUTH_INPUT_CLASS}
            value={factorId}
            disabled={busy}
            onChange={(event) => {
              setSelectedId(event.target.value);
              setCode("");
            }}
          >
            {factors.map((factor) => <option key={factor.id} value={factor.id}>{factor.name}</option>)}
          </select>
        </label>
      )}

      {factorId && (
        <div>
          <label htmlFor="mfa-code" className={AUTH_LABEL_CLASS}>6자리 인증 코드</label>
          <OtpCodeInput
            value={code}
            onChange={(value) => {
              setCode(value);
              if (value.length === 6) void verifyCode(value);
            }}
            readOnly={busy}
          />
        </div>
      )}

      {error && <p role="alert" className={AUTH_ERROR_CLASS}>{error}</p>}

      {factorId ? (
        <button type="submit" disabled={busy || code.length !== 6} className={AUTH_ACTION_CLASS}>
          {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          {busy ? "인증 중…" : "인증하고 로그인"}
        </button>
      ) : (
        <button type="button" onClick={startEnrollment} disabled={busy} className={AUTH_ACTION_CLASS}>
          {busy && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
          {busy ? "등록 준비 중…" : "인증 앱 등록"}
        </button>
      )}
    </form>
  );
}
