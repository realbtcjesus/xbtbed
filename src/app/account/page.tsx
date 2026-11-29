import { revalidatePath } from "next/cache";
import { Button } from "@/components/ui/button";
import { Hint, Input, Label, Textarea } from "@/components/ui/input";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Account" };

async function saveProfile(formData: FormData) {
  "use server";
  const user = await requireUser("/account");
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 1000);
  await db.user.update({ where: { id: user.id }, data: { name: name || null, bio: bio || null } });
  revalidatePath("/", "layout");
}

export default async function AccountPage() {
  const current = await requireUser("/account");
  const user = await db.user.findUniqueOrThrow({ where: { id: current.id } });

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-semibold">Account</h1>
      <p className="mt-1 text-foreground/70">{user.email}</p>
      <form action={saveProfile} className="mt-8 space-y-5">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" defaultValue={user.name ?? ""} autoComplete="name" />
          <Hint>Hosts and guests see your first name.</Hint>
        </div>
        <div>
          <Label htmlFor="bio">About you (optional)</Label>
          <Textarea id="bio" name="bio" defaultValue={user.bio ?? ""} rows={4} />
        </div>
        <Button type="submit">Save</Button>
      </form>
      <p className="mt-10 text-sm text-foreground/60">
        Trips, wishlists, payment history and ID verification are added in the next phases.
      </p>
    </div>
  );
}
