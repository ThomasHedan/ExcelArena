import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to ExcelArena with a magic link.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-6 py-20">
      <header className="mb-10 text-center">
        <h1 className="font-display m-0 text-3xl font-semibold tracking-[-0.02em]">
          Welcome back.
        </h1>
        <p className="text-muted-foreground m-0 mt-3 text-sm">
          Sign in with a magic link — no password to remember.
        </p>
      </header>
      <Card>
        <LoginForm />
      </Card>
    </div>
  );
}
