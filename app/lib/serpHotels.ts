// SerpApi Google Hotels client. Server-side only (uses the private key from
// SERPAPI_KEY). Returns normalised hotel results in PLN. If no key is set,
// returns null so the UI can fall back to a Booking.com search link.
export type Hotel = {
  name: string;
  stars: number | null;
  rating: number | null;
  reviews: number | null;
  perNight: number | null;
  perNightLabel: string | null;
  total: number | null;
  totalLabel: string | null;
  thumbnail: string | null;
  link: string | null;
};

export function hotelsEnabled(): boolean {
  return !!process.env.SERPAPI_KEY;
}

type SerpProperty = {
  name?: string;
  extracted_hotel_class?: number;
  overall_rating?: number;
  reviews?: number;
  rate_per_night?: { lowest?: string; extracted_lowest?: number };
  total_rate?: { lowest?: string; extracted_lowest?: number };
  thumbnail?: string;
  images?: { thumbnail?: string; original_image?: string }[];
  link?: string;
};

export async function searchHotels(params: {
  query: string;
  checkIn: string; // yyyy-mm-dd
  checkOut: string; // yyyy-mm-dd
  adults?: number;
  minStars?: number;
  limit?: number;
}): Promise<Hotel[] | null> {
  const key = process.env.SERPAPI_KEY;
  if (!key) return null;

  const stars = [3, 4, 5].filter((s) => s >= Math.min(Math.max(params.minStars ?? 3, 3), 5));
  const qs = new URLSearchParams({
    engine: "google_hotels",
    q: params.query,
    check_in_date: params.checkIn,
    check_out_date: params.checkOut,
    adults: String(params.adults ?? 2),
    currency: "PLN",
    gl: "pl",
    hl: "pl",
    sort_by: "3", // lowest price
    hotel_class: stars.join(","),
    api_key: key,
  });

  try {
    const res = await fetch(`https://serpapi.com/search.json?${qs.toString()}`, {
      next: { revalidate: 3600 }, // cache an hour — SerpApi searches cost quota
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { properties?: SerpProperty[]; error?: string };
    if (data.error || !data.properties) return [];

    return data.properties.slice(0, params.limit ?? 4).map((p) => ({
      name: p.name ?? "Hotel",
      stars: p.extracted_hotel_class ?? null,
      rating: p.overall_rating ?? null,
      reviews: p.reviews ?? null,
      perNight: p.rate_per_night?.extracted_lowest ?? null,
      perNightLabel: p.rate_per_night?.lowest ?? null,
      total: p.total_rate?.extracted_lowest ?? null,
      totalLabel: p.total_rate?.lowest ?? null,
      thumbnail: p.thumbnail ?? p.images?.[0]?.thumbnail ?? null,
      link: p.link ?? null,
    }));
  } catch {
    return [];
  }
}
