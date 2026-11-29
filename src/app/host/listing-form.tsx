"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Hint, Input, Label, Select, Textarea } from "@/components/ui/input";
import { AMENITIES, CANCELLATION_POLICIES, PROPERTY_TYPES, ROOM_TYPES, US_STATES } from "@/lib/constants";
import { CURRENCY_LABEL, type CurrencyCode } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { SaveListingState } from "./actions";

export type ListingFormValues = Record<string, string | boolean | string[] | undefined> & {
  amenities?: string[];
};

type Props = {
  action: (state: SaveListingState, formData: FormData) => Promise<SaveListingState>;
  defaults: ListingFormValues;
  manualCoordinates: boolean;
  submitLabel: string;
};

export function ListingForm({ action, defaults: initialDefaults, manualCoordinates, submitLabel }: Props) {
  let defaults = initialDefaults;
  const [state, formAction, pending] = useActionState(action, {});
  // After a failed save, show what the host typed instead of the old values.
  if (state.values) defaults = state.values;
  const [currency, setCurrency] = useState<CurrencyCode>((defaults.priceCurrency as CurrencyCode) ?? "USD");
  const e = state.errors ?? {};
  const d = (k: string) => (typeof defaults[k] === "string" ? (defaults[k] as string) : undefined);
  const amountHint = currency === "USD" ? "In US dollars, e.g. 145" : `In ${currency}, e.g. 0.0021 (up to 8 decimals)`;
  const unit = currency === "USD" ? "$" : currency;

  return (
    <form action={formAction} className="space-y-10" noValidate>
      {state.message && (
        <p
          role="status"
          className={cn(
            "rounded-lg px-4 py-3 text-sm font-medium",
            state.saved ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800",
          )}
        >
          {state.message}
        </p>
      )}

      <Section title="The basics" description="Guests see this first, so make it clear and inviting.">
        <Field name="title" label="Listing title" error={e.title}>
          <Input id="title" name="title" defaultValue={d("title")} maxLength={80} placeholder="Sunny bungalow near the lake" aria-invalid={!!e.title} />
        </Field>
        <Field name="description" label="Description" error={e.description}>
          <Textarea id="description" name="description" defaultValue={d("description")} rows={6} placeholder="What makes your place special? What's nearby?" aria-invalid={!!e.description} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="propertyType" label="Property type" error={e.propertyType}>
            <Select id="propertyType" name="propertyType" defaultValue={d("propertyType") ?? "HOUSE"}>
              {PROPERTY_TYPES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </Select>
          </Field>
          <Field name="roomType" label="Guests get" error={e.roomType}>
            <Select id="roomType" name="roomType" defaultValue={d("roomType") ?? "ENTIRE_PLACE"}>
              {ROOM_TYPES.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Field name="maxGuests" label="Guests" error={e.maxGuests}>
            <Input id="maxGuests" name="maxGuests" type="number" min={1} defaultValue={d("maxGuests") ?? "2"} />
          </Field>
          <Field name="bedrooms" label="Bedrooms" error={e.bedrooms}>
            <Input id="bedrooms" name="bedrooms" type="number" min={0} defaultValue={d("bedrooms") ?? "1"} />
          </Field>
          <Field name="beds" label="Beds" error={e.beds}>
            <Input id="beds" name="beds" type="number" min={1} defaultValue={d("beds") ?? "1"} />
          </Field>
          <Field name="bathrooms" label="Bathrooms" error={e.bathrooms}>
            <Input id="bathrooms" name="bathrooms" type="number" min={0} step={0.5} defaultValue={d("bathrooms") ?? "1"} />
          </Field>
        </div>
      </Section>

      <Section
        title="Location"
        description="Your exact address is only shared with guests after their booking is confirmed. Before that, the map shows an approximate area."
      >
        <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
          <Field name="street" label="Street address" error={e.street}>
            <Input id="street" name="street" autoComplete="address-line1" defaultValue={d("street")} aria-invalid={!!e.street} />
          </Field>
          <Field name="unit" label="Apt, suite (optional)" error={e.unit}>
            <Input id="unit" name="unit" autoComplete="address-line2" defaultValue={d("unit")} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field name="city" label="City" error={e.city}>
            <Input id="city" name="city" autoComplete="address-level2" defaultValue={d("city")} aria-invalid={!!e.city} />
          </Field>
          <Field name="state" label="State" error={e.state}>
            <Select id="state" name="state" defaultValue={d("state") ?? ""} aria-invalid={!!e.state}>
              <option value="" disabled>Choose…</option>
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </Select>
          </Field>
          <Field name="postalCode" label="ZIP code" error={e.postalCode}>
            <Input id="postalCode" name="postalCode" inputMode="numeric" autoComplete="postal-code" defaultValue={d("postalCode")} aria-invalid={!!e.postalCode} />
          </Field>
        </div>
        {manualCoordinates && (
          <div className="rounded-xl border border-dashed p-4">
            <p className="text-sm text-foreground/70">
              The map service (Mapbox) isn&apos;t connected yet, so enter the coordinates by hand. Once Mapbox is set up,
              addresses are found automatically and these boxes disappear.
            </p>
            <div className="mt-3 grid gap-5 sm:grid-cols-2">
              <Field name="manualLatitude" label="Latitude" error={e.manualLatitude}>
                <Input id="manualLatitude" name="manualLatitude" inputMode="decimal" defaultValue={d("manualLatitude")} placeholder="30.2672" />
              </Field>
              <Field name="manualLongitude" label="Longitude" error={e.manualLongitude}>
                <Input id="manualLongitude" name="manualLongitude" inputMode="decimal" defaultValue={d("manualLongitude")} placeholder="-97.7431" />
              </Field>
            </div>
          </div>
        )}
      </Section>

      <Section title="Amenities" description="Tick everything guests can use.">
        <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {AMENITIES.map((a) => (
            <label key={a.value} className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="amenities"
                value={a.value}
                defaultChecked={defaults.amenities?.includes(a.value)}
                className="size-5 accent-[var(--brand)]"
              />
              {a.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="House rules" description="Check-in and checkout times, plus anything guests should know.">
        <div className="grid grid-cols-2 gap-5 sm:max-w-sm">
          <Field name="checkInTime" label="Check-in after" error={e.checkInTime}>
            <Input id="checkInTime" name="checkInTime" type="time" defaultValue={d("checkInTime") ?? "15:00"} />
          </Field>
          <Field name="checkOutTime" label="Checkout by" error={e.checkOutTime}>
            <Input id="checkOutTime" name="checkOutTime" type="time" defaultValue={d("checkOutTime") ?? "11:00"} />
          </Field>
        </div>
        <Field name="houseRules" label="Rules (optional)" error={e.houseRules}>
          <Textarea id="houseRules" name="houseRules" defaultValue={d("houseRules")} rows={4} placeholder={"No parties or events\nQuiet hours after 10 pm"} />
        </Field>
      </Section>

      <Section title="Pricing" description="Prices are in the currency you choose here. Guests paying another way see it converted at checkout.">
        <Field name="priceCurrency" label="Price this listing in" error={e.priceCurrency}>
          <Select
            id="priceCurrency"
            name="priceCurrency"
            value={currency}
            onChange={(ev) => setCurrency(ev.target.value as CurrencyCode)}
            className="sm:max-w-xs"
          >
            {(["USD", "BTC", "XBT"] as const).map((c) => (
              <option key={c} value={c}>{CURRENCY_LABEL[c]}</option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="basePrice" label={`Nightly price (${unit})`} error={e.basePrice}>
            <Input id="basePrice" name="basePrice" inputMode="decimal" defaultValue={d("basePrice")} aria-invalid={!!e.basePrice} />
            <Hint>{amountHint}</Hint>
          </Field>
          <Field name="weekendPrice" label={`Weekend price, Fri & Sat (${unit}, optional)`} error={e.weekendPrice}>
            <Input id="weekendPrice" name="weekendPrice" inputMode="decimal" defaultValue={d("weekendPrice")} />
            <Hint>Leave empty to use the nightly price.</Hint>
          </Field>
          <Field name="cleaningFee" label={`Cleaning fee, once per stay (${unit})`} error={e.cleaningFee}>
            <Input id="cleaningFee" name="cleaningFee" inputMode="decimal" defaultValue={d("cleaningFee")} />
          </Field>
          <Field name="taxRate" label="Lodging tax rate (%)" error={e.taxRate}>
            <Input id="taxRate" name="taxRate" inputMode="decimal" defaultValue={d("taxRate") ?? "0"} />
            <Hint>Shown to guests and added to their total. Ask your accountant for your local rate.</Hint>
          </Field>
          <Field name="extraGuestFee" label={`Extra-guest fee per night (${unit}, optional)`} error={e.extraGuestFee}>
            <Input id="extraGuestFee" name="extraGuestFee" inputMode="decimal" defaultValue={d("extraGuestFee")} />
          </Field>
          <Field name="extraGuestsAfter" label="Charged for each guest above" error={e.extraGuestsAfter}>
            <Input id="extraGuestsAfter" name="extraGuestsAfter" type="number" min={1} defaultValue={d("extraGuestsAfter")} />
          </Field>
          <Field name="weeklyDiscountPct" label="Weekly discount, 7+ nights (%)" error={e.weeklyDiscountPct}>
            <Input id="weeklyDiscountPct" name="weeklyDiscountPct" type="number" min={0} max={90} defaultValue={d("weeklyDiscountPct") ?? "0"} />
          </Field>
          <Field name="monthlyDiscountPct" label="Monthly discount, 28+ nights (%)" error={e.monthlyDiscountPct}>
            <Input id="monthlyDiscountPct" name="monthlyDiscountPct" type="number" min={0} max={90} defaultValue={d("monthlyDiscountPct") ?? "0"} />
          </Field>
          <Field name="minNights" label="Minimum nights" error={e.minNights}>
            <Input id="minNights" name="minNights" type="number" min={1} defaultValue={d("minNights") ?? "1"} />
          </Field>
          <Field name="maxNights" label="Maximum nights" error={e.maxNights}>
            <Input id="maxNights" name="maxNights" type="number" min={1} defaultValue={d("maxNights") ?? "365"} />
          </Field>
        </div>
        <p className="rounded-lg bg-muted px-4 py-3 text-sm">
          xbtbed keeps a 10% host fee from each stay. Guests pay no separate service fee.
        </p>
      </Section>

      <Section title="How guests can pay" description="You'll connect your bank (for USD) and your wallets (for BTC and XBT) before bookings open.">
        <div className="space-y-3">
          {(
            [
              ["acceptsUSD", "US dollars (card, through Stripe)"],
              ["acceptsBTC", "Bitcoin (BTC), paid straight to your wallet"],
              ["acceptsXBT", "Bitcoin BLAKE2b (XBT), paid straight to your wallet"],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" name={name} defaultChecked={defaults[name] === true} className="size-5 accent-[var(--brand)]" />
              {label}
            </label>
          ))}
        </div>
        <FieldError message={e.accepts} />
      </Section>

      <Section title="Cancellation policy" description="Applies to every booking of this listing.">
        <div className="space-y-3">
          {CANCELLATION_POLICIES.map((p) => (
            <label key={p.value} className="flex cursor-pointer gap-3 rounded-xl border p-4 has-[:checked]:border-foreground has-[:checked]:ring-1 has-[:checked]:ring-foreground">
              <input
                type="radio"
                name="cancellationPolicy"
                value={p.value}
                defaultChecked={(d("cancellationPolicy") ?? "MODERATE") === p.value}
                className="mt-1 size-4 accent-[var(--brand)]"
              />
              <span>
                <span className="font-semibold">{p.label}</span>
                <span className="block text-sm text-foreground/70">{p.summary} {p.details}</span>
              </span>
            </label>
          ))}
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-foreground/70">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ name, label, error, children }: { name: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      {children}
      <FieldError message={error} />
    </div>
  );
}
