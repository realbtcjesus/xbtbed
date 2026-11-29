import { cn } from "@/lib/utils";

type Block = { startDate: Date; endDate: Date };

const DAY = 24 * 60 * 60 * 1000;

/** Two months side by side. Unavailable nights are crossed out. */
export function AvailabilityCalendar({
  blocks,
  checkIn,
  checkOut,
  months = 2,
}: {
  blocks: Block[];
  checkIn?: string | null;
  checkOut?: string | null;
  months?: number;
}) {
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const blocked = (t: number) => blocks.some((b) => t >= b.startDate.getTime() && t < b.endDate.getTime());
  const inStart = checkIn ? Date.parse(`${checkIn}T00:00:00Z`) : null;
  const inEnd = checkOut ? Date.parse(`${checkOut}T00:00:00Z`) : null;

  return (
    <div className="grid gap-8 sm:grid-cols-2">
      {Array.from({ length: months }, (_, m) => {
        const first = new Date(Date.UTC(today.getFullYear(), today.getMonth() + m, 1));
        const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
        const lead = first.getUTCDay();
        return (
          <div key={m}>
            <p className="mb-3 text-center font-semibold">
              {first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}
            </p>
            <div className="grid grid-cols-7 text-center text-xs text-foreground/60">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d} className="py-1">{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 text-center text-sm">
              {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const t = first.getTime() + i * DAY;
                const past = t < todayUtc;
                const off = past || blocked(t);
                const selected = inStart != null && inEnd != null && t >= inStart && t <= inEnd;
                return (
                  <span
                    key={i}
                    className={cn(
                      "mx-auto flex size-9 items-center justify-center rounded-full",
                      off && "text-foreground/30",
                      off && !past && "line-through",
                      selected && "bg-foreground font-semibold text-background",
                    )}
                    aria-label={off ? "Unavailable" : undefined}
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
