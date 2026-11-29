import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-foreground/70 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <p>© {new Date().getFullYear()} xbtbed · United States only</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/search" className="hover:underline">
            Find a stay
          </Link>
          <Link href="/host" className="hover:underline">
            Host your place
          </Link>
          <span className="text-foreground/50">Pay in USD · BTC · XBT</span>
        </nav>
      </div>
    </footer>
  );
}
