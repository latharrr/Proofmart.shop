"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import SubmitButton from "@/components/site/submit-button";

// The forms are server components posting to server actions. These add only
// what a browser can do better: show the password, warn about Caps Lock, and
// keep the email you typed after a failed attempt.

const EMAIL_KEY = "pm-auth-email";

function readEmail(): string {
  try {
    return window.sessionStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeEmail(value: string) {
  try {
    window.sessionStorage.setItem(EMAIL_KEY, value);
  } catch {
    /* storage blocked: nothing to remember, nothing breaks */
  }
}

export function EmailField({
  label = "Email",
  invalid,
  describedBy,
  restore,
  autoFocus,
  error,
}: {
  label?: string;
  invalid?: boolean;
  describedBy?: string;
  /** After a failed attempt the action redirects with an empty form; put back what was typed. */
  restore?: boolean;
  autoFocus?: boolean;
  /** A message about this field, shown directly under it. */
  error?: ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current?.value) writeEmail(ref.current.value); // Typed or autofilled before this script ran.
    const saved = restore && readEmail();
    // React resets the form once its action ends, so this has to be the value it resets to.
    if (saved && ref.current) ref.current.defaultValue = saved;
  }, [restore]);

  return (
    <div className="field">
      <label htmlFor="email">{label}</label>
      <input
        ref={ref}
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus={autoFocus}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => writeEmail(e.currentTarget.value)}
      />
      {error}
    </div>
  );
}

export function PasswordField({
  label = "Password",
  autoComplete,
  minLength,
  hint,
  invalid,
  describedBy,
  autoFocus,
  aside,
  error,
}: {
  label?: string;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  /** Persistent guidance under the field, e.g. the length rule. */
  hint?: string;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
  /** Shown under the field, e.g. the forgot-password link. */
  aside?: ReactNode;
  /** A message about this field, shown directly under it. */
  error?: ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const hintId = useId();
  const capsId = useId();
  const described = [describedBy, hint ? hintId : null, capsLock ? capsId : null].filter(Boolean).join(" ") || undefined;

  const checkCaps = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") setCapsLock(e.getModifierState("CapsLock"));
  };

  return (
    <div className="field">
      <label htmlFor="password">{label}</label>
      <div className="field-password">
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={minLength}
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          aria-describedby={described}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          onBlur={() => setCapsLock(false)}
        />
        <button type="button" aria-controls="password" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible((v) => !v)}>
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error}
      {hint && (
        <p id={hintId} className="note">
          {hint}
        </p>
      )}
      {capsLock && (
        <p id={capsId} className="note" role="status">
          Caps Lock is on.
        </p>
      )}
      {aside}
    </div>
  );
}

/**
 * "Send a new confirmation email", placed inside the sign-in form so it can
 * reuse the address already typed there. It is a plain button, not a second
 * submit, so pressing Enter still signs in.
 */
export function ResendButton({ action }: { action: (formData: FormData) => Promise<void> }) {
  const [pending, start] = useTransition();
  const [missing, setMissing] = useState(false);
  return (
    <>
      <button
        type="button"
        className="textbtn"
        disabled={pending}
        onClick={() => {
          const input = document.getElementById("email") as HTMLInputElement | null;
          const email = input?.value.trim() ?? "";
          if (!email || (input && !input.checkValidity())) {
            setMissing(true);
            input?.focus();
            return;
          }
          setMissing(false);
          const fd = new FormData();
          fd.set("email", email);
          start(() => action(fd));
        }}
      >
        {pending ? "Sending" : "Send a new link"}
      </button>
      {missing && (
        <p className="note" role="status">
          Type your email above first.
        </p>
      )}
    </>
  );
}

export { SubmitButton };
