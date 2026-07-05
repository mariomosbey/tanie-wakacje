// SerpApi Google Flights client (server-side, uses SERPAPI_KEY). Returns a
// single leg's options across ALL airlines + connections — much broader than
// the direct Ryanair/Wizz APIs (includes LOT, Lufthansa, self-transfers, etc.).
import type { FlightOption } from "@/app/lib/flights";

export function googleFlightsEnabled(): boolean {
  return !!process.env.SERPAPI_KEY;
}

type Segment = {
  departure_airport?: { id?: string; time?: string };
  arrival_airport?: { id?: string; time?: string };
  airline?: string;
  flight_number?: string;
};
type Itinerary = {
  flights?: Segment[];
  layovers?: unknown[];
  price?: number;
};

// "2026-08-23 14:35" → "2026-08-23T14:35" so Date parses it consistently.
function toIso(t?: string): string | undefined {
  return t ? t.replace(" ", "T") : undefined;
}

function bookingLink(origin: string, dest: string, date: string): string {
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(
    `Flights from ${origin} to ${dest} on ${date}`,
  )}`;
}

export async function googleFlightsLeg(
  origin: string,
  dest: string,
  date: string, // yyyy-mm-dd
): Promise<FlightOption[]> {
  const key = process.env.SERPAPI_KEY;
  if (!key) return [];

  const qs = new URLSearchParams({
    engine: "google_flights",
    departure_id: origin,
    arrival_id: dest,
    outbound_date: date,
    type: "2", // one-way (round trip needs a two-step token flow)
    currency: "PLN",
    hl: "pl",
    gl: "pl",
    adults: "1",
    api_key: key,
  });

  try {
    const res = await fetch(`https://serpapi.com/search.json?${qs.toString()}`, {
      next: { revalidate: 3600 }, // cache 1h — SerpApi searches cost quota
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      best_flights?: Itinerary[];
      other_flights?: Itinerary[];
      error?: string;
    };
    if (data.error) return [];

    const itineraries = [
      ...(data.best_flights ?? []),
      ...(data.other_flights ?? []),
    ];

    return itineraries
      .filter((it) => it.flights?.length && typeof it.price === "number")
      .map((it): FlightOption => {
        const segs = it.flights!;
        const first = segs[0];
        const last = segs[segs.length - 1];
        const airlines = [...new Set(segs.map((s) => s.airline).filter(Boolean))];
        const airline =
          airlines.length === 1 ? airlines[0]! : "Kilka linii";
        return {
          airline,
          origin,
          dest,
          departure: toIso(first.departure_airport?.time) ?? `${date}T00:00`,
          arrival: toIso(last.arrival_airport?.time),
          flightNumber: segs.length === 1 ? first.flight_number : undefined,
          price: it.price!,
          currency: "PLN",
          stops: it.layovers?.length ?? 0,
          bookingUrl: bookingLink(origin, dest, date),
        };
      })
      .sort((a, b) => a.price - b.price);
  } catch {
    return [];
  }
}
