import Link from "next/link";
import type { Deal } from "@/app/lib/ryanair";
import { flagEmoji } from "@/app/lib/airports";
import {
  formatPrice,
  nightsBetween,
  nightsLabel,
  formatDate,
} from "@/app/lib/format";

// A single "tanie wyjazdy" tile: destination photo, nights on top,
// price on the bottom. Clicking opens the trip detail page.
export function TripCard({
  deal,
  image,
  stars,
}: {
  deal: Deal;
  image?: string | null;
  stars?: number;
}) {
  const dest = deal.outbound.to;
  const origin = deal.outbound.from;
  const nights = deal.inbound
    ? nightsBetween(deal.outbound.departure, deal.inbound.departure)
    : 0;

  const params = new URLSearchParams({
    out: deal.outbound.departure,
    city: dest.city,
    country: dest.countryName,
    cc: dest.countryCode,
    price: String(deal.totalPrice),
  });
  if (deal.inbound) params.set("in", deal.inbound.departure);
  if (stars) params.set("stars", String(stars));
  const href = `/wyjazd/${origin.iata}/${dest.iata}?${params.toString()}`;

  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-2xl shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={dest.city}
          loading="lazy"
          className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-64 w-full items-center justify-center bg-gradient-to-br from-brand to-brand-dark">
          <span className="font-display text-5xl text-white/70">
            {dest.city.charAt(0)}
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30" />

      {nights > 0 && (
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-foreground">
          {nightsLabel(nights)}
        </span>
      )}

      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <div className="flex items-center gap-2 text-xl font-semibold drop-shadow">
          <span>{flagEmoji(dest.countryCode)}</span>
          <span className="font-display">{dest.city}</span>
        </div>
        <p className="text-sm text-white/80">
          z {origin.city} · {formatDate(deal.outbound.departure)}
        </p>
        <div className="mt-2 flex items-end justify-between">
          <span className="text-2xl font-bold drop-shadow">
            {formatPrice(deal.totalPrice, deal.currency)}
          </span>
          <span className="text-xs text-white/80">lot w obie strony</span>
        </div>
      </div>
    </Link>
  );
}
