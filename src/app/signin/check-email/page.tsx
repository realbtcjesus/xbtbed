import { MailCheck } from "lucide-react";

export const metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center sm:py-24">
      <MailCheck className="mx-auto size-12 text-brand" />
      <h1 className="mt-4 text-2xl font-semibold">Check your email</h1>
      <p className="mt-2 text-foreground/70">
        We sent you a sign-in link. Open it on this device to finish signing in. The link works for 24 hours.
      </p>
      <p className="mt-6 text-sm text-foreground/60">Don&apos;t see it? Check your spam folder.</p>
    </div>
  );
}
