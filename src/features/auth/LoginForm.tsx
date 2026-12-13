"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { requestCode, verifyCode, type LoginState } from "./actions";

const t = ru.auth;
const RESEND_AFTER_S = 60;

/**
 * Вход в два шага: почта → код из письма. Состояние шага приходит с сервера
 * (Server Actions), поэтому форма работает и до загрузки JS.
 */
export function LoginForm({ next }: { next: string }) {
  const [sendState, send, sending] = useActionState(requestCode, { step: "email", email: "" });
  const [verifyState, verify, verifying] = useActionState<LoginState, FormData>(verifyCode, {
    step: "code",
    email: "",
  });
  const [editing, setEditing] = useState(false);
  /** «У меня уже есть код»: письмо пришло раньше, отправлять новое не нужно. */
  const [manualEmail, setManualEmail] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);

  const onCodeStep = manualEmail !== null || (sendState.step === "code" && !editing);
  const email = manualEmail ?? sendState.email;

  useEffect(() => {
    if (onCodeStep) codeRef.current?.focus();
  }, [onCodeStep, sendState.sentAt]);

  if (!onCodeStep) {
    return (
      <form
        action={(data) => {
          setEditing(false);
          setManualEmail(null);
          send(data);
        }}
        className="flex flex-col gap-4"
        noValidate
      >
        {sendState.errors?.form && (
          <Notice tone="error" role="alert">
            {sendState.errors.form}
          </Notice>
        )}
        <input type="hidden" name="next" value={next} />
        <Input
          label={t.email}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t.emailPlaceholder}
          defaultValue={email}
          onChange={(event) => setEmailDraft(event.target.value)}
          error={sendState.errors?.email}
          required
          autoFocus
        />
        <Button type="submit" size="lg" loading={sending}>
          {t.sendCode}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            const value = (emailDraft || email).trim();
            if (value) setManualEmail(value);
          }}
        >
          {t.haveCode}
        </Button>
        <PrivacyNote />
      </form>
    );
  }

  const errors = verifyState.errors;
  return (
    <div className="flex flex-col gap-4">
      {manualEmail === null && (
        <Notice tone="success" title={t.codeSentTitle} role="status">
          {t.codeSent(email)}
        </Notice>
      )}
      <form action={verify} className="flex flex-col gap-4" noValidate>
        {errors?.form && (
          <Notice tone="error" role="alert">
            {errors.form}
          </Notice>
        )}
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="next" value={next} />
        <Input
          ref={codeRef}
          label={t.code}
          hint={t.codeHint}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={12}
          error={errors?.code}
          required
          className="tracking-widest figures"
        />
        <Button type="submit" size="lg" loading={verifying}>
          {t.verify}
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setEditing(true);
            setManualEmail(null);
          }}
        >
          {t.changeEmail}
        </Button>
        <ResendButton
          sentAt={sendState.sentAt ?? 0}
          email={email}
          next={next}
          onSend={(data) => {
            setManualEmail(null);
            send(data);
          }}
          pending={sending}
        />
      </div>
    </div>
  );
}

function ResendButton({
  sentAt,
  email,
  next,
  onSend,
  pending,
}: {
  sentAt: number;
  email: string;
  next: string;
  onSend: (data: FormData) => void;
  pending: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, RESEND_AFTER_S - Math.floor((now - sentAt) / 1000));

  return (
    <form action={onSend}>
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next} />
      <Button type="submit" variant="ghost" size="sm" disabled={left > 0} loading={pending}>
        {left > 0 ? t.resendIn(left) : t.resend}
      </Button>
    </form>
  );
}

function PrivacyNote() {
  return (
    <p className="text-xs text-muted">
      {t.privacy}{" "}
      <Link href={routes.privacy} className="underline underline-offset-2 hover:text-ink">
        {t.privacyLink}
      </Link>
    </p>
  );
}
