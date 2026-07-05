// Real destination photography via the MediaWiki (Wikipedia) API — keyless.
// The REST summary endpoint only serves fixed thumbnail sizes, but the Action
// API's `pageimages` with `pithumbsize` returns a properly generated thumbnail
// URL that the Wikimedia CDN will serve. Resolved server-side and cached.
import type { Deal } from "@/app/lib/ryanair";

const UA =
  "tanie-wakacje/1.0 (personal travel-deals project; +https://github.com)";

async function queryPageImage(
  params: Record<string, string>,
  width: number,
): Promise<string | null> {
  const url =
    "https://en.wikipedia.org/w/api.php?" +
    new URLSearchParams({
      action: "query",
      prop: "pageimages",
      pithumbsize: String(width),
      format: "json",
      formatversion: "2",
      ...params,
    }).toString();

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      next: { revalidate: 604800 }, // cache a week — city photos rarely change
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: { thumbnail?: { source?: string } }[] };
    };
    return data.query?.pages?.[0]?.thumbnail?.source ?? null;
  } catch {
    return null;
  }
}

export async function resolveCityImage(
  city: string,
  width = 800,
): Promise<string | null> {
  // Direct title lookup first (covers most cities), then a full-text search
  // fallback for names that don't match a Wikipedia title exactly
  // (e.g. "Palma" → "Palma de Mallorca").
  return (
    (await queryPageImage({ titles: city, redirects: "1" }, width)) ??
    (await queryPageImage(
      { generator: "search", gsrsearch: `${city} city`, gsrlimit: "1" },
      width,
    ))
  );
}

// Attach a resolved photo URL to each deal (parallel, best-effort).
export async function withCityImages(
  deals: Deal[],
  width = 800,
): Promise<{ deal: Deal; image: string | null }[]> {
  return Promise.all(
    deals.map(async (deal) => ({
      deal,
      image: await resolveCityImage(deal.outbound.to.city, width),
    })),
  );
}

// Verified high-quality Wikimedia photos for the landing-page modes.
// IMPORTANT: use the 1280px width the Action API generates — arbitrary widths
// (e.g. 1600/1920) are not cached by Wikimedia and return HTTP 400 when hotlinked.
export const HERO_FLIGHTS =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Evening_light_over_Barcelona.jpg/1280px-Evening_light_over_Barcelona.jpg";
export const HERO_HOTELS =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Amalfi_sea_view_Italy.JPG/1280px-Amalfi_sea_view_Italy.JPG";
export const HERO_TRIPS =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Oia_sunset_-_panoramio_%282%29.jpg/1280px-Oia_sunset_-_panoramio_%282%29.jpg";
