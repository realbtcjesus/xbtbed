import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  location?: string;
  checkIn?: string | null;
  checkOut?: string | null;
  guests?: number;
  className?: string;
  /** Other filters to keep when the search is submitted again. */
  keep?: Record<string, string | undefined>;
};

export function SearchBar({ location, checkIn, checkOut, guests, className, keep = {} }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form
      action="/search"
      className={cn(
        "grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-md md:flex md:items-stretch md:rounded-full",
        className,
      )}
    >
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label className="col-span-2 flex flex-col bg-background px-5 py-2.5 md:flex-[1.6] md:rounded-l-full md:px-6 md:py-3">
        <span className="text-xs font-semibold">Where</span>
        <input
          name="location"
          defaultValue={location}
          placeholder="City or state, e.g. Austin, TX"
          className="bg-transparent text-sm outline-none placeholder:text-foreground/50"
        />
      </label>
      <label className="flex flex-col bg-background px-5 py-2.5 md:flex-1 md:py-3">
        <span className="text-xs font-semibold">Check in</span>
        <input type="date" name="checkIn" min={today} defaultValue={checkIn ?? ""} className="bg-transparent text-sm outline-none" />
      </label>
      <label className="flex flex-col bg-background px-5 py-2.5 md:flex-1 md:py-3">
        <span className="text-xs font-semibold">Checkout</span>
        <input type="date" name="checkOut" min={today} defaultValue={checkOut ?? ""} className="bg-transparent text-sm outline-none" />
      </label>
      <div className="col-span-2 flex items-center gap-3 bg-background py-2 pl-5 pr-2 md:flex-1 md:rounded-r-full">
        <label className="flex flex-1 flex-col">
          <span className="text-xs font-semibold">Guests</span>
          <input
            type="number"
            name="guests"
            min={1}
            max={50}
            defaultValue={guests && guests > 1 ? guests : ""}
            placeholder="Add guests"
            className="w-full bg-transparent text-sm outline-none placeholder:text-foreground/50"
          />
        </label>
        <button
          type="submit"
          className="flex h-12 items-center gap-2 rounded-full bg-brand px-4 font-semibold text-white hover:bg-brand-dark"
        >
          <Search className="size-4" strokeWidth={3} />
          <span>Search</span>
        </button>
      </div>
    </form>
  );
}
