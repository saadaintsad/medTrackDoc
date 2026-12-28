"use client";
// Runs in the browser, because it shows errors and switches the button off.

import { useActionState, useEffect, useRef } from "react";
import { login, type LoginState } from "./actions";

const firstState: LoginState = { error: null, username: "" };

const inputStyle =
  "mt-1.5 block h-12 w-full rounded-md bg-surface px-3.5 text-base outline-accent focus-visible:outline-2 focus-visible:outline-offset-2";

export function LoginForm() {
  // state: the last answer from the server. isPending: true while we wait for it.
  const [state, formAction, isPending] = useActionState(login, firstState);
  const passwordRef = useRef<HTMLInputElement>(null);
  const isWrongLogin = state.error === "wrong-login";

  // After an error, put the cursor in the (now empty) password box.
  useEffect(() => {
    if (state.error) passwordRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} className="mt-5">
      <label htmlFor="username" className="block text-sm font-medium">
        Username
      </label>
      <input
        id="username"
        name="username"
        type="text"
        required
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.username}
        className={`${inputStyle} border border-border`}
      />

      <label htmlFor="password" className="mt-5 block text-sm font-medium">
        Password
      </label>
      <input
        ref={passwordRef}
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        aria-invalid={isWrongLogin}
        aria-describedby={state.error ? "login-error" : undefined}
        className={`${inputStyle} ${isWrongLogin ? "border-2 border-danger" : "border border-border"}`}
      />

      {isWrongLogin && (
        <p id="login-error" role="alert" className="mt-1.5 text-sm text-danger">
          Username or password is wrong. Try again.
        </p>
      )}
      {state.error === "no-database" && (
        <p
          id="login-error"
          role="alert"
          className="mt-5 rounded-md bg-danger-tint px-3.5 py-3 text-base text-danger"
        >
          Can&apos;t reach the database. Your login was not checked. Try again in a moment.
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="mt-5 h-12 w-full cursor-pointer rounded-md bg-accent text-base font-semibold text-white outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-70"
      >
        {isPending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
