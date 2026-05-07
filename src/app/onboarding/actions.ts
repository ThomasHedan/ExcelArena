"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    "3–20 chars, lowercase letters, digits or underscore.",
  );

const FormSchema = z.object({ username: UsernameSchema });

export type OnboardingState =
  | { status: "idle" }
  | { status: "error"; message: string };

export async function setUsername(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const parsed = FormSchema.safeParse({ username: formData.get("username") });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Invalid username.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({ username: parsed.data.username })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { status: "error", message: "This username is already taken." };
    }
    return { status: "error", message: error.message };
  }

  revalidatePath("/", "layout");
  redirect("/");
}
