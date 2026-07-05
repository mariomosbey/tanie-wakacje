// Server-side wrapper around Wizz Air's public booking API.
// The wizzair.com HTML site is behind a CAPTCHA, but the be.wizzair.com API
// host answers JSON directly. The version segment (e.g. 29.5.0) changes over
// time, so we discover it from the homepage and cache it, with a fallback.

const FALLBACK_HOST = "be.wizzair.com/29.5.0/Api";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

let cached: { host: string; at: number } | null = null;

async function getWizzHost(): Promise<string> {
  if (cached && Date.now() - cached.at < 6 * 3600 * 1000) return cached.host;
  try {
    const res = await fetch("https://wizzair.com/en-gb", {
      headers: { "User-Agent": UA },
      next: { revalidate: 21600 }, // 6h
    });
    const html = await res.text();
    const m = html.match(/be\.wizzair\.com\/[0-9]+\.[0-9]+\.[0-9]+\/Api/);
    if (m) {
      cached = { host: m[0], at: Date.now() };
      return m[0];
    }
  } catch {
    // fall through to the last known good host
  }
  return FALLBACK_HOST;
}

export type WizzDay = { date: string; price: number; currency: string };

// Cheapest fare per day for a single one-way route over a date window.
export async function wizzOneWay(
  origin: string,
  destination: string,
  from: string,
  to: string,
): Promise<WizzDay[]> {
  const host = await getWizzHost();
  try {
    const res = await fetch(`https://${host}/search/timetable`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": UA,
        Origin: "https://www.wizzair.com",
        Referer: "https://www.wizzair.com/",
      },
      body: JSON.stringify({
        flightList: [
          { departureStation: origin, arrivalStation: destination, from, to },
        ],
        priceType: "regular",
        adultCount: 1,
        childCount: 0,
        infantCount: 0,
      }),
      next: { revalidate: 1800 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      outboundFlights?: {
        departureDate: string;
        price?: { amount: number; currencyCode: string };
      }[];
    };
    return (data.outboundFlights ?? [])
      .filter((f) => f.price && f.price.amount > 0)
      .map((f) => ({
        date: f.departureDate,
        price: f.price!.amount,
        currency: f.price!.currencyCode,
      }));
  } catch {
    return [];
  }
}

// The single cheapest one-way fare for a route in a window, or null.
export async function wizzCheapestOneWay(
  origin: string,
  destination: string,
  from: string,
  to: string,
): Promise<WizzDay | null> {
  const days = await wizzOneWay(origin, destination, from, to);
  if (!days.length) return null;
  return days.reduce((min, d) => (d.price < min.price ? d : min));
}
