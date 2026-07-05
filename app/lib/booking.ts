// Deep links out to airline booking pages and Booking.com hotel search.
// These carry the user straight to a prefilled search on the partner site.

function ymd(iso: string): string {
  return iso.slice(0, 10);
}

export function ryanairBookingUrl(
  origin: string,
  dest: string,
  outDate: string,
  inDate?: string,
): string {
  const p = new URLSearchParams({
    adults: "1",
    teens: "0",
    children: "0",
    infants: "0",
    dateOut: ymd(outDate),
    originIata: origin,
    destinationIata: dest,
    isReturn: inDate ? "true" : "false",
  });
  if (inDate) p.set("dateIn", ymd(inDate));
  return `https://www.ryanair.com/gb/en/trip/flights/select?${p.toString()}`;
}

export function wizzBookingUrl(
  origin: string,
  dest: string,
  outDate: string,
): string {
  // Wizz deep-link into the flight-select step.
  return `https://www.wizzair.com/en-gb/booking/select-flight/${origin}/${dest}/${ymd(
    outDate,
  )}/null/1/0/0/null`;
}

// Booking.com search for hotels in a city for the given nights, filtered to
// minStars..5 (e.g. minStars=4 → 4–5 star only). Defaults to 3–5.
export function hotelSearchUrl(
  city: string,
  checkin: string,
  checkout: string,
  adults = 2,
  minStars = 3,
): string {
  const stars = [3, 4, 5].filter((s) => s >= Math.min(Math.max(minStars, 3), 5));
  const p = new URLSearchParams({
    ss: city,
    checkin: ymd(checkin),
    checkout: ymd(checkout),
    group_adults: String(adults),
    group_children: "0",
    no_rooms: "1",
    order: "price",
    nflt: stars.map((s) => `class=${s}`).join(";"),
  });
  return `https://www.booking.com/searchresults.html?${p.toString()}`;
}
