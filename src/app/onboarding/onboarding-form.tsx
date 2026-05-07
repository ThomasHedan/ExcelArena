"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setUsername, type OnboardingState } from "./actions";

const INITIAL: OnboardingState = { status: "idle" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? "Saving…" : "Continue"}
    </Button>
  );
}

export function OnboardingForm() {
  const [state, action] = useActionState(setUsername, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <label htmlFor="username" className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs font-medium">
          Username
        </span>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[a-z0-9_]{3,20}"
          placeholder="alex_morel"
          invalid={state.status === "error"}
          aria-describedby={
            state.status === "error" ? "username-error" : "username-hint"
          }
        />
        <span id="username-hint" className="text-muted-foreground text-xs">
          3–20 chars · lowercase letters, digits, underscore.
        </span>
      </label>

      {state.status === "error" && (
        <p
          id="username-error"
          className="-mt-2 text-xs text-[#DC2626]"
          role="alert"
        >
          {state.message}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
