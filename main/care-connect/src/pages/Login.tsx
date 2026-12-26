import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navigate, useLocation } from "react-router-dom";
import { Field, Notice } from "../components/ui";
import { accountSchema, type AccountValues } from "../lib/accountForm";
import { errorMessage } from "../lib/errors";
import { useAuth } from "../state/auth";

export default function Login() {
  const { user, login, signup } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const joining = mode === "signup";

  const resolver = useMemo(() => zodResolver(accountSchema(mode)), [mode]);
  const { register, handleSubmit, watch, clearErrors, formState: { errors, isSubmitting } } = useForm<AccountValues>({
    resolver,
    defaultValues: { email: "", password: "", isNgo: false },
  });
  const isNgo = watch("isNgo");

  // Signed in, here or already: go back to where they were headed.
  if (user) return <Navigate to={from} replace />;

  function swap() {
    setMode(joining ? "login" : "signup");
    setAuthError(null);
    clearErrors();
  }

  async function submit(v: AccountValues) {
    setAuthError(null);
    try {
      if (!joining) await login(v.email, v.password);
      else {
        await signup({
          email: v.email,
          password: v.password,
          name: v.name ?? "",
          ngo: v.isNgo
            ? { orgName: v.orgName ?? "", regNo: v.regNo ?? "", address: v.address ?? "", website: v.website, contact: v.contact }
            : undefined,
        });
      }
    } catch (e) {
      setAuthError(errorMessage(e, joining ? "Couldn't create your account. Try again." : "Couldn't log you in. Try again."));
    }
  }

  return (
    <div className="page max-w-xl">
      <h1>{joining ? "Create an account" : "Log in"}</h1>
      <p className="mt-3 text-muted">
        {joining ? "Already have one?" : "New to Care Connect?"}{" "}
        <button type="button" onClick={swap} className="link min-h-[44px]">{joining ? "Log in" : "Create an account"}</button>
      </p>

      <form onSubmit={handleSubmit(submit)} noValidate className="panel mt-6 space-y-5">
        {joining && (
          <Field label="Full name" error={errors.name?.message}>
            <input {...register("name")} className="input" autoComplete="name" />
          </Field>
        )}
        <Field label="Email" error={errors.email?.message}>
          <input type="email" {...register("email")} className="input" autoComplete="email" />
        </Field>
        <Field label="Password" error={errors.password?.message} hint={joining ? "At least 6 characters" : undefined}>
          <input type="password" {...register("password")} className="input" autoComplete={joining ? "new-password" : "current-password"} />
        </Field>

        {joining && (
          <label className="flex min-h-[44px] items-center gap-3">
            <input type="checkbox" {...register("isNgo")} className="h-5 w-5 rounded border-[#84958d] text-green" />
            I represent an NGO or student club
          </label>
        )}

        {joining && isNgo && (
          <fieldset className="space-y-5 border-t border-line pt-5">
            <legend className="sr-only">Organisation details</legend>
            <p className="text-muted">An admin checks these details. You can reserve at the normal price until you're approved, then it's free.</p>
            <Field label="Organisation name" error={errors.orgName?.message}><input {...register("orgName")} className="input" autoComplete="organization" /></Field>
            <Field label="Registration number" error={errors.regNo?.message}><input {...register("regNo")} className="input" /></Field>
            <Field label="Registered address" error={errors.address?.message}><textarea {...register("address")} rows={3} className="input py-3" autoComplete="street-address" /></Field>
            <Field label="Website (optional)" error={errors.website?.message}><input type="url" {...register("website")} className="input" placeholder="https://example.org" /></Field>
            <Field label="Contact number (optional)"><input type="tel" {...register("contact")} className="input" autoComplete="tel" /></Field>
          </fieldset>
        )}

        {authError && <Notice>{authError}</Notice>}
        <button disabled={isSubmitting} className="btn btn-primary w-full">
          {isSubmitting ? "One moment…" : joining ? "Create account" : "Log in"}
        </button>
      </form>
    </div>
  );
}
