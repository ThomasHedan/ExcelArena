import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = {
  title: "Choose your username",
};

const PLACEHOLDER_USERNAME = /^u_[0-9a-f]{8}(_\d+)?$/;

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!PLACEHOLDER_USERNAME.test(user.profile.username)) redirect("/");

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-6 py-20">
      <header className="mb-10 text-center">
        <h1 className="font-display m-0 text-3xl font-semibold tracking-[-0.02em]">
          Pick your handle.
        </h1>
        <p className="text-muted-foreground m-0 mt-3 text-sm">
          This is how you appear on the leaderboard and in puzzle reviews.
        </p>
      </header>
      <Card>
        <OnboardingForm />
      </Card>
    </div>
  );
}
