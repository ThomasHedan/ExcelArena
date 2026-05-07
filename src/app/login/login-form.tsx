"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithMagicLink, type SignInState } from "./actions";

const INITIAL: SignInState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? "Sending…" : "Email me a magic link"}
    </Button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(signInWithMagicLink, INITIAL);

  if (state.status === "sent") {
    return (
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <CheckCircle2 size={32} className="text-[var(--accent)]" aria-hidden />
        <h2 className="font-display m-0 text-xl font-medium">
          Check your inbox
        </h2>
        <p className="text-muted-foreground m-0 text-sm">
          We sent a magic link to{" "}
          <span className="text-foreground font-mono">{state.email}</span>.
          Click the link to sign in. You can close this tab.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <label htmlFor="email" className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs font-medium">
          Work email
        </span>
        <div className="relative">
          <Mail
            size={16}
            className="text-muted-foreground absolute top-1/2 left-3.5 -translate-y-1/2"
            aria-hidden
          />
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="alex.morel@studio.fr"
            invalid={state.status === "error"}
            className="pl-10"
            aria-describedby={
              state.status === "error" ? "email-error" : undefined
            }
          />
        </div>
      </label>

      {state.status === "error" && (
        <p
          id="email-error"
          className="-mt-2 text-xs text-[#DC2626]"
          role="alert"
        >
          {state.message}
        </p>
      )}

      <SubmitButton />

      <p className="text-muted-foreground mt-2 text-center text-xs">
        We&rsquo;ll create your account on first sign-in. No password.
      </p>
    </form>
  );
}
