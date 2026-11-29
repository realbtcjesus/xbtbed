import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "./db";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
};

/** The signed-in person, or null. Suspended accounts count as signed out. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, image: true, isAdmin: true, suspendedAt: true },
  });
  if (!user || user.suspendedAt) return null;
  return { id: user.id, name: user.name, email: user.email, image: user.image, isAdmin: user.isAdmin };
}

/** Like getCurrentUser, but sends signed-out visitors to the sign-in page. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(returnTo)}`);
  return user;
}
