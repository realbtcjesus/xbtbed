import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { appendFile } from "node:fs/promises";
import { db } from "@/lib/db";

const hasResend = Boolean(process.env.AUTH_RESEND_KEY);
const hasGoogle = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
const isDev = process.env.NODE_ENV !== "production";

/** On a developer computer without Resend, sign-in links are printed instead of emailed. */
async function logSignInLink({ identifier, url }: { identifier: string; url: string }) {
  const line = `${new Date().toISOString()} ${identifier} ${url}\n`;
  console.log(`\n[xbtbed] Sign-in link for ${identifier}:\n${url}\n`);
  await appendFile(".dev-sign-in-links.log", line).catch(() => {});
}

const providers: NextAuthConfig["providers"] = [];

if (hasResend) {
  providers.push(
    Resend({
      apiKey: process.env.AUTH_RESEND_KEY,
      from: process.env.EMAIL_FROM ?? "xbtbed <onboarding@resend.dev>",
    }),
  );
} else if (isDev) {
  providers.push(
    Resend({ apiKey: "not-used-in-dev", from: "dev@localhost", sendVerificationRequest: logSignInLink }),
  );
}

if (hasGoogle) providers.push(Google({ allowDangerousEmailAccountLinking: true }));

export const authProviders = { email: hasResend || isDev, google: hasGoogle };

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The adapter's types come from the default Prisma package; ours is generated into src/.
  adapter: PrismaAdapter(db as unknown as Parameters<typeof PrismaAdapter>[0]),
  providers,
  session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
  trustHost: true,
  pages: { signIn: "/signin", verifyRequest: "/signin/check-email", error: "/signin" },
  callbacks: {
    async signIn({ user }) {
      if (!user?.id) return true; // brand-new user, nothing to check yet
      const existing = await db.user.findUnique({ where: { id: user.id }, select: { suspendedAt: true } });
      return existing?.suspendedAt ? "/signin?error=Suspended" : true;
    },
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});
