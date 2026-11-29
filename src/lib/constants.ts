import type { CancellationPolicy, PropertyType, RoomType } from "@/generated/prisma/enums";

export const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: "HOUSE", label: "House" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "CONDO", label: "Condo" },
  { value: "TOWNHOUSE", label: "Townhouse" },
  { value: "CABIN", label: "Cabin" },
  { value: "COTTAGE", label: "Cottage" },
  { value: "GUESTHOUSE", label: "Guesthouse" },
  { value: "LOFT", label: "Loft" },
  { value: "TINY_HOME", label: "Tiny home" },
  { value: "OTHER", label: "Other" },
];

export const ROOM_TYPES: { value: RoomType; label: string }[] = [
  { value: "ENTIRE_PLACE", label: "Entire place" },
  { value: "PRIVATE_ROOM", label: "Private room" },
  { value: "SHARED_ROOM", label: "Shared room" },
];

export const AMENITIES: { value: string; label: string; group: string }[] = [
  { value: "wifi", label: "Wifi", group: "Essentials" },
  { value: "kitchen", label: "Kitchen", group: "Essentials" },
  { value: "washer", label: "Washer", group: "Essentials" },
  { value: "dryer", label: "Dryer", group: "Essentials" },
  { value: "air_conditioning", label: "Air conditioning", group: "Essentials" },
  { value: "heating", label: "Heating", group: "Essentials" },
  { value: "workspace", label: "Dedicated workspace", group: "Essentials" },
  { value: "tv", label: "TV", group: "Essentials" },
  { value: "free_parking", label: "Free parking", group: "Features" },
  { value: "ev_charger", label: "EV charger", group: "Features" },
  { value: "pool", label: "Pool", group: "Features" },
  { value: "hot_tub", label: "Hot tub", group: "Features" },
  { value: "patio", label: "Patio or balcony", group: "Features" },
  { value: "bbq_grill", label: "BBQ grill", group: "Features" },
  { value: "fireplace", label: "Indoor fireplace", group: "Features" },
  { value: "gym", label: "Gym", group: "Features" },
  { value: "beach_access", label: "Beach access", group: "Location" },
  { value: "lake_access", label: "Lake access", group: "Location" },
  { value: "ski_in_out", label: "Ski-in/ski-out", group: "Location" },
  { value: "pets_allowed", label: "Pets allowed", group: "Policies" },
  { value: "self_check_in", label: "Self check-in", group: "Policies" },
  { value: "smoke_alarm", label: "Smoke alarm", group: "Safety" },
  { value: "co_alarm", label: "Carbon monoxide alarm", group: "Safety" },
  { value: "first_aid_kit", label: "First aid kit", group: "Safety" },
  { value: "fire_extinguisher", label: "Fire extinguisher", group: "Safety" },
];

export const AMENITY_LABEL: Record<string, string> = Object.fromEntries(
  AMENITIES.map((a) => [a.value, a.label]),
);

export const CANCELLATION_POLICIES: {
  value: CancellationPolicy;
  label: string;
  summary: string;
  details: string;
}[] = [
  {
    value: "FLEXIBLE",
    label: "Flexible",
    summary: "Full refund up to 24 hours before check-in.",
    details:
      "After that, the first night is not refunded, but unused later nights are refunded.",
  },
  {
    value: "MODERATE",
    label: "Moderate",
    summary: "Full refund up to 5 days before check-in.",
    details: "After that, the host keeps 1 night plus 50% of the remaining nights.",
  },
  {
    value: "LIMITED",
    label: "Limited",
    summary: "Full refund up to 14 days before check-in.",
    details: "After that, 50% refund until 7 days before check-in. No refund after that.",
  },
  {
    value: "FIRM",
    label: "Firm",
    summary: "Full refund up to 30 days before check-in.",
    details: "After that, 50% refund until 7 days before check-in. No refund after that.",
  },
];

export const CANCELLATION_EXTRA =
  "Every policy also gives a full refund if the guest cancels within 24 hours of booking. Cleaning fees are always refunded if the guest never checks in.";

export const US_STATES: { code: string; name: string }[] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
].map(([code, name]) => ({ code, name }));

export const MIN_PHOTOS_TO_PUBLISH = 5;
