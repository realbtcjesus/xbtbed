import Link from "next/link";
import { Menu, Search, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { signOutAction } from "@/app/signin/actions";
import { Logo } from "./logo";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-10">
        <Link href="/" aria-label="xbtbed home" className="shrink-0">
          <Logo />
        </Link>

        <Link
          href="/search"
          className="hidden items-center gap-3 rounded-full border py-2 pl-5 pr-2 text-sm font-medium shadow-sm transition hover:shadow-md md:flex"
        >
          <span>Anywhere</span>
          <span className="h-5 w-px bg-border" />
          <span>Any week</span>
          <span className="h-5 w-px bg-border" />
          <span className="font-normal text-foreground/60">Add guests</span>
          <span className="flex size-8 items-center justify-center rounded-full bg-brand text-white">
            <Search className="size-4" strokeWidth={3} />
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <Link href="/host" className="hidden rounded-full px-4 py-2.5 text-sm font-semibold hover:bg-muted sm:block">
            {user ? "Host dashboard" : "Host your place"}
          </Link>
          <Link href="/search" aria-label="Search" className="rounded-full p-2.5 hover:bg-muted md:hidden">
            <Search className="size-5" />
          </Link>
          <details className="relative">
            <summary
              className="flex cursor-pointer list-none items-center gap-2 rounded-full border px-2 py-1.5 transition hover:shadow-md [&::-webkit-details-marker]:hidden"
              aria-label="Account menu"
            >
              <Menu className="ml-1 size-4" />
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.image} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-foreground/70 text-white">
                  {user?.name ? (
                    <span className="text-sm font-semibold">{user.name.charAt(0).toUpperCase()}</span>
                  ) : (
                    <UserRound className="size-5" />
                  )}
                </span>
              )}
            </summary>
            <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border bg-background py-2 text-sm shadow-xl">
              {user ? (
                <>
                  <p className="truncate px-4 py-2 text-foreground/60">{user.email}</p>
                  <MenuLink href="/host">Host dashboard</MenuLink>
                  <MenuLink href="/host/listings/new">Create a listing</MenuLink>
                  <MenuLink href="/account">Account</MenuLink>
                  <div className="my-2 border-t" />
                  <form action={signOutAction}>
                    <button className="w-full px-4 py-2.5 text-left hover:bg-muted">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <MenuLink href="/signin" bold>
                    Sign in or sign up
                  </MenuLink>
                  <div className="my-2 border-t" />
                  <MenuLink href="/host">Host your place</MenuLink>
                </>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ href, children, bold }: { href: string; children: React.ReactNode; bold?: boolean }) {
  return (
    <Link href={href} className={`block px-4 py-2.5 hover:bg-muted ${bold ? "font-semibold" : ""}`}>
      {children}
    </Link>
  );
}
