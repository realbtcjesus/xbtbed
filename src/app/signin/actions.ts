"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";

function safeCallback(value: FormDataEntryValue | null) {
  const url = typeof value === "string" ? value : "/";
  // Only allow paths on this site, never another website.
  return url.startsWith("/") && !url.startsWith("//") ? url : "/";
}

export type EmailSignInState = { error?: string };

export async function emailSignInAction(_prev: EmailSignInState, formData: FormData): Promise<EmailSignInState> {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { error: "Enter a valid email address." };
  try {
    await signIn("resend", {
      email: email.data,
      redirectTo: safeCallback(formData.get("callbackUrl")),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: "We couldn't send the sign-in email. Please try again." };
    throw error;
  }
  redirect("/signin/check-email");
}

export async function googleSignInAction(formData: FormData) {
  await signIn("google", { redirectTo: safeCallback(formData.get("callbackUrl")) });
}

export async function signOutAction() {
  await signOut({ redirect: false });
  redirect("/");
}
