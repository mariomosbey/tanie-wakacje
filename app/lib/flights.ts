// Unified per-leg flight options for the trip detail page.
// With a SerpApi key: Google Flights (all airlines + connections).
// Without one: the free Ryanair + Wizz Air direct APIs.
import { searchOneWay } from "@/app/lib/ryanair";
import { wizzOneWay } from "@/app/lib/wizzair";
import { ryanairBookingUrl, wizzBookingUrl } from "@/app/lib/booking";
import { googleFlightsLeg, googleFlightsEnabled } from "@/app/lib/serpFlights";

// Wizz returns fares in the departure airport's local currency, so inbound
// legs come back in EUR/SEK/etc. We convert to PLN with approximate rates so
// prices are comparable (site already flags prices as indicative). Refresh
// these occasionally or swap for a live FX feed.
const FX_TO_PLN: Record<string, number> = {
  PLN: 1,
  EUR: 4.3,
  GBP: 5.1,
  SEK: 0.39,
  NOK: 0.38,
  DKK: 0.58,
  CHF: 4.6,
  HUF: 0.011,
  RON: 0.86,
  BGN: 2.2,
  CZK: 0.18,
  USD: 4.0,
};

function toPLN(amount: number, currency: string): number {
  const rate = FX_TO_PLN[currency];
  return rate ? Math.round(amount * rate) : amount;
}

export type FlightOption = {
  airline: string;
  origin: string;
  dest: string;
  departure: string; // ISO
  arrival?: string;
  flightNumber?: string;
  price: number;
  currency: string;
  bookingUrl: string;
  stops?: number; // number of layovers (0 = direct)
};

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Options for one direction on a given date. Uses Google Flights (all airlines
// + connections) when a SerpApi key is configured, otherwise merges the free
// Ryanair + Wizz Air direct APIs over a small window around the date.
export async function getLegOptions(
  origin: string,
  dest: string,
  date: string, // yyyy-mm-dd
  max = 5,
): Promise<FlightOption[]> {
  if (googleFlightsEnabled()) {
    const g = await googleFlightsLeg(origin, dest, date);
    if (g.length) return g.slice(0, max);
    // fall through to the free APIs if Google returns nothing for this route
  }

  const from = addDays(date, -1);
  const to = addDays(date, 2);
  const [ryanairRes, wizzRes] = await Promise.allSettled([
    searchOneWay({ origin, destination: dest, outFrom: from, outTo: to, limit: 30 }),
    wizzOneWay(origin, dest, from, to),
  ]);

  const options: FlightOption[] = [];

  if (ryanairRes.status === "fulfilled") {
    for (const d of ryanairRes.value) {
      const o = d.outbound;
      options.push({
        airline: "Ryanair",
        origin,
        dest,
        departure: o.departure,
        arrival: o.arrival,
        flightNumber: o.flightNumber,
        price: o.price,
        currency: o.currency,
        bookingUrl: ryanairBookingUrl(origin, dest, o.departure),
      });
    }
  }

  if (wizzRes.status === "fulfilled") {
    for (const day of wizzRes.value) {
      options.push({
        airline: "Wizz Air",
        origin,
        dest,
        departure: day.date,
        price: toPLN(day.price, day.currency),
        currency: "PLN",
        bookingUrl: wizzBookingUrl(origin, dest, day.date),
      });
    }
  }

  return options.sort((a, b) => a.price - b.price).slice(0, max);
}
