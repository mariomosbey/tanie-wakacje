// Thin server-side wrapper around Ryanair's public fare-finder API.
// No API key required. This runs only on the server (API routes / server
// components) so the upstream calls never hit the browser (avoids CORS and
// keeps our app free to add other providers later behind the same shape).

const BASE = "https://services-api.ryanair.com/farfnd/v4";

// ---- Shapes we normalise everything into for the UI ----
export type Airport = {
  iata: string;
  name: string;
  city: string;
  countryName: string;
  countryCode: string;
};

export type Leg = {
  from: Airport;
  to: Airport;
  departure: string; // ISO local time
  arrival: string;
  flightNumber: string;
  price: number;
  currency: string;
};

export type Deal = {
  id: string;
  outbound: Leg;
  inbound?: Leg; // present for round trips
  totalPrice: number;
  currency: string;
  roundTrip: boolean;
};

// ---- Raw Ryanair JSON shapes (only the bits we use) ----
type RyanairAirport = {
  iataCode: string;
  name: string;
  countryName: string;
  city: { name: string; countryCode: string };
};
type RyanairLeg = {
  departureAirport: RyanairAirport;
  arrivalAirport: RyanairAirport;
  departureDate: string;
  arrivalDate: string;
  flightNumber: string;
  price: { value: number; currencyCode: string };
};
type RyanairFare = {
  outbound: RyanairLeg;
  inbound?: RyanairLeg;
  summary: { price: { value: number; currencyCode: string } };
};
type RyanairResponse = { fares: RyanairFare[] };

function mapAirport(a: RyanairAirport): Airport {
  return {
    iata: a.iataCode,
    name: a.name,
    city: a.city?.name ?? a.name,
    countryName: a.countryName,
    countryCode: a.city?.countryCode ?? "",
  };
}

function mapLeg(l: RyanairLeg): Leg {
  return {
    from: mapAirport(l.departureAirport),
    to: mapAirport(l.arrivalAirport),
    departure: l.departureDate,
    arrival: l.arrivalDate,
    flightNumber: l.flightNumber,
    price: l.price.value,
    currency: l.price.currencyCode,
  };
}

async function fetchRyanair(path: string, revalidate = 1800): Promise<RyanairResponse> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "User-Agent": "Mozilla/5.0 (tanie-wakacje)",
      Accept: "application/json",
    },
    next: { revalidate }, // cache each query for 30 min
  });
  if (!res.ok) {
    throw new Error(`Ryanair API ${res.status} for ${path}`);
  }
  return (await res.json()) as RyanairResponse;
}

// ---- Date helpers ----
function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function addDays(d: Date, days: number): Date {
  const n = new Date(d);
  n.setDate(n.getDate() + days);
  return n;
}

// ---------------------------------------------------------------------------
// Round-trip search from a single origin (used by main panel + Loty tab)
// ---------------------------------------------------------------------------
export type RoundTripParams = {
  origin: string;
  destination?: string; // iata; omit for "anywhere"
  country?: string; // ISO country code (e.g. "es") — filter by destination country
  outFrom?: string; // yyyy-mm-dd
  outTo?: string;
  inFrom?: string;
  inTo?: string;
  durationFrom?: number;
  durationTo?: number;
  priceMax?: number;
  limit?: number;
};

export async function searchRoundTrip(p: RoundTripParams): Promise<Deal[]> {
  const today = new Date();
  const outFrom = p.outFrom ?? iso(today);
  const outTo = p.outTo ?? iso(addDays(today, 90));
  const inFrom = p.inFrom ?? outFrom;
  const inTo = p.inTo ?? iso(addDays(new Date(outTo), 21));

  const qs = new URLSearchParams({
    departureAirportIataCode: p.origin,
    outboundDepartureDateFrom: outFrom,
    outboundDepartureDateTo: outTo,
    inboundDepartureDateFrom: inFrom,
    inboundDepartureDateTo: inTo,
    durationFrom: String(p.durationFrom ?? 2),
    durationTo: String(p.durationTo ?? 16),
    currency: "PLN",
    // Ryanair's roundTripFares endpoint rejects limits above ~20.
    limit: String(Math.min(p.limit ?? 20, 20)),
  });
  if (p.destination) qs.set("arrivalAirportIataCode", p.destination);
  if (p.country) qs.set("arrivalCountryCode", p.country.toLowerCase());
  if (p.priceMax) qs.set("priceValueTo", String(p.priceMax));

  const data = await fetchRyanair(`/roundTripFares?${qs.toString()}`);
  return (data.fares ?? [])
    .filter((f) => f.inbound)
    .map((f) => {
      const outbound = mapLeg(f.outbound);
      const inbound = mapLeg(f.inbound!);
      return {
        id: `${outbound.flightNumber}-${inbound.flightNumber}-${outbound.departure}`,
        outbound,
        inbound,
        totalPrice: f.summary.price.value,
        currency: f.summary.price.currencyCode,
        roundTrip: true,
      };
    });
}

// ---------------------------------------------------------------------------
// One-way search (Loty tab option)
// ---------------------------------------------------------------------------
export type OneWayParams = {
  origin: string;
  destination?: string;
  outFrom?: string;
  outTo?: string;
  priceMax?: number;
  limit?: number;
};

export async function searchOneWay(p: OneWayParams): Promise<Deal[]> {
  const today = new Date();
  const outFrom = p.outFrom ?? iso(today);
  const outTo = p.outTo ?? iso(addDays(today, 90));

  const qs = new URLSearchParams({
    departureAirportIataCode: p.origin,
    outboundDepartureDateFrom: outFrom,
    outboundDepartureDateTo: outTo,
    currency: "PLN",
    limit: String(p.limit ?? 20),
  });
  if (p.destination) qs.set("arrivalAirportIataCode", p.destination);
  if (p.priceMax) qs.set("priceValueTo", String(p.priceMax));

  const data = await fetchRyanair(`/oneWayFares?${qs.toString()}`);
  return (data.fares ?? []).map((f) => {
    const outbound = mapLeg(f.outbound);
    return {
      id: `${outbound.flightNumber}-${outbound.departure}`,
      outbound,
      totalPrice: f.summary.price.value,
      currency: f.summary.price.currencyCode,
      roundTrip: false,
    };
  });
}

// ---------------------------------------------------------------------------
// Main panel: cheapest round-trip deals across several Polish airports.
// Fetches origins in parallel, dedupes by destination city (keeping the
// cheapest), and returns the best offers overall.
// ---------------------------------------------------------------------------
export async function getMainPanelDeals(
  origins: string[],
  count = 12,
): Promise<Deal[]> {
  const results = await Promise.allSettled(
    origins.map((o) => searchRoundTrip({ origin: o, limit: 15 })),
  );

  const all: Deal[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
  }

  // Keep only the cheapest deal per destination city so the panel is varied.
  const cheapestByCity = new Map<string, Deal>();
  for (const d of all) {
    const key = d.outbound.to.city.toLowerCase();
    const existing = cheapestByCity.get(key);
    if (!existing || d.totalPrice < existing.totalPrice) {
      cheapestByCity.set(key, d);
    }
  }

  return [...cheapestByCity.values()]
    .sort((a, b) => a.totalPrice - b.totalPrice)
    .slice(0, count);
}

// ---------------------------------------------------------------------------
// Trip proposals: cheapest round trips to a chosen COUNTRY in a chosen month
// for a chosen stay length, across several Polish origins in parallel.
// Keeps the cheapest per destination city so proposals are varied.
// ---------------------------------------------------------------------------
export async function getTripProposals(p: {
  origins: string[];
  country: string;
  monthStart: string; // yyyy-mm-dd (first day of month)
  monthEnd: string; // yyyy-mm-dd (last day of month)
  nights: number;
  count?: number;
}): Promise<Deal[]> {
  // ±1 night flexibility finds noticeably better fares.
  const durationFrom = Math.max(1, p.nights - 1);
  const durationTo = p.nights + 1;
  // The return can spill into the next month for late-month departures.
  const inTo = iso(addDays(new Date(p.monthEnd), durationTo));

  const results = await Promise.allSettled(
    p.origins.map((origin) =>
      searchRoundTrip({
        origin,
        country: p.country,
        outFrom: p.monthStart,
        outTo: p.monthEnd,
        inFrom: p.monthStart,
        inTo,
        durationFrom,
        durationTo,
        limit: 20,
      }),
    ),
  );

  const all: Deal[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") all.push(...r.value);
  }

  const cheapestByCity = new Map<string, Deal>();
  for (const d of all) {
    const key = d.outbound.to.city.toLowerCase();
    const existing = cheapestByCity.get(key);
    if (!existing || d.totalPrice < existing.totalPrice) {
      cheapestByCity.set(key, d);
    }
  }

  return [...cheapestByCity.values()]
    .sort((a, b) => a.totalPrice - b.totalPrice)
    .slice(0, p.count ?? 12);
}
