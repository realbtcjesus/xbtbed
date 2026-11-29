import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authProviders } from "@/auth";
import { getCurrentUser } from "@/lib/session";
import { googleSignInAction } from "./actions";
import { EmailSignInForm } from "./email-form";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  Suspended: "This account is suspended. Contact xbtbed support for help.",
  Verification: "That sign-in link has expired or was already used. Request a new one below.",
  OAuthAccountNotLinked: "This email is already linked to another sign-in method.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl = "/", error } = await searchParams;
  if (await getCurrentUser()) redirect(callbackUrl.startsWith("/") ? callbackUrl : "/");

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="rounded-2xl border p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold">Welcome to xbtbed</h1>
        <p className="mt-1 text-foreground/70">Sign in or create an account. No password needed.</p>

        {error && (
          <p className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {ERRORS[error] ?? "Something went wrong signing in. Please try again."}
          </p>
        )}

        {authProviders.email && <EmailSignInForm callbackUrl={callbackUrl} />}

        {authProviders.google && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs text-foreground/50">
              <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
            </div>
            <form action={googleSignInAction}>
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <button className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-foreground/80 font-semibold hover:bg-muted">
                <GoogleIcon /> Continue with Google
              </button>
            </form>
          </>
        )}

        {!authProviders.email && !authProviders.google && (
          <p className="mt-6 text-sm text-foreground/70">
            Sign-in isn&apos;t set up yet. Add the Resend or Google keys in Vercel settings.
          </p>
        )}
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.7-4.9h-4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  );
}
