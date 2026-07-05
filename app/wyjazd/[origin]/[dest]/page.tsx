import Link from "next/link";
import { getLegOptions, type FlightOption } from "@/app/lib/flights";
import { hotelSearchUrl } from "@/app/lib/booking";
import { resolveCityImage } from "@/app/lib/images";
import { searchHotels, type Hotel } from "@/app/lib/serpHotels";
import { flagEmoji } from "@/app/lib/airports";
import {
  formatPrice,
  formatDate,
  formatTime,
  nightsBetween,
  nightsLabel,
} from "@/app/lib/format";

function isValidDate(iso: string | undefined): iso is string {
  return !!iso && !Number.isNaN(new Date(iso).getTime());
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function TripPage({
  params,
  searchParams,
}: {
  params: Promise<{ origin: string; dest: string }>;
  searchParams: Promise<{ [k: string]: string | undefined }>;
}) {
  const { origin, dest } = await params;
  const sp = await searchParams;

  const city = sp.city ?? dest;
  const country = sp.country ?? "";
  const cc = sp.cc ?? "";
  const outDate = isValidDate(sp.out) ? sp.out : new Date().toISOString();
  const inDate = isValidDate(sp.in) ? sp.in : undefined;
  const nights = inDate ? nightsBetween(outDate, inDate) : null;
  const minStars = ["3", "4", "5"].includes(sp.stars ?? "") ? Number(sp.stars) : 3;

  const checkOut = inDate ?? addDays(outDate, 3);

  const [outbound, inbound, banner, hotels] = await Promise.all([
    getLegOptions(origin, dest, outDate.slice(0, 10)),
    inDate
      ? getLegOptions(dest, origin, inDate.slice(0, 10))
      : Promise.resolve([] as FlightOption[]),
    resolveCityImage(city, 1200),
    searchHotels({
      query: city,
      checkIn: outDate.slice(0, 10),
      checkOut: checkOut.slice(0, 10),
      minStars,
      limit: 4,
    }),
  ]);

  const hotelUrl = hotelSearchUrl(city, outDate, checkOut, 2, minStars);

  // Package estimate: cheapest round-trip flight (passed from the card) plus
  // the cheapest hotel's total stay.
  const flightPrice = Number(sp.price) || null;
  const cheapestHotelTotal =
    hotels && hotels.length
      ? Math.min(...hotels.filter((h) => h.total != null).map((h) => h.total!))
      : null;
  const packageTotal =
    flightPrice != null && cheapestHotelTotal != null
      ? Math.round(flightPrice + cheapestHotelTotal)
      : null;

  return (
    <div>
      {/* Banner */}
      <div
        className="relative h-56 w-full bg-brand-dark sm:h-72"
        style={
          banner
            ? {
                backgroundImage: `url(${banner})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/20" />
        <div className="relative mx-auto flex h-full max-w-5xl flex-col justify-end px-4 pb-6 text-white">
          <Link href="/" className="mb-auto pt-5 text-sm text-white/80 hover:text-white">
            ← Wróć do okazji
          </Link>
          <h1 className="font-display text-4xl font-semibold drop-shadow">
            {flagEmoji(cc)} {city}
          </h1>
          <p className="text-white/85">
            {country && `${country} · `}
            {formatDate(outDate)}
            {inDate && ` – ${formatDate(inDate)}`}
            {nights && ` · ${nightsLabel(nights)}`}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-3">
        {/* Flights */}
        <div className="lg:col-span-2 space-y-8">
          <LegSection
            title={`Lot tam · ${origin} → ${dest}`}
            options={outbound}
          />
          {inDate && (
            <LegSection
              title={`Lot powrotny · ${dest} → ${origin}`}
              options={inbound}
            />
          )}
        </div>

        {/* Hotel */}
        <aside className="space-y-4">
          {packageTotal != null && (
            <div className="rounded-2xl border border-brand/30 bg-brand/10 p-5">
              <p className="text-sm text-muted">Szacunkowy pakiet</p>
              <p className="font-display text-3xl font-bold text-brand-dark">
                ≈ {formatPrice(packageTotal)}
              </p>
              <p className="mt-1 text-xs text-muted">
                lot w obie strony + najtańszy hotel {minStars}★
                {nights ? ` (${nightsLabel(nights)})` : ""} za 2 os.
              </p>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold">Hotele</h2>
            <p className="mt-1 text-sm text-muted">
              {minStars === 5 ? "5★" : `${minStars}–5★`} w mieście {city}
              {nights ? ` · ${nightsLabel(nights)}` : ""} · 2 os.
            </p>

            {hotels === null ? (
              <p className="mt-3 text-xs text-muted">
                Podgląd cen hoteli jest wyłączony. Zobacz oferty na Booking.com
                poniżej.
              </p>
            ) : hotels.length === 0 ? (
              <p className="mt-3 text-xs text-muted">
                Brak wyników hoteli dla tych dat — sprawdź na Booking.com.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {hotels.map((h, i) => (
                  <HotelRow key={`${h.name}-${i}`} hotel={h} city={city} />
                ))}
              </ul>
            )}

            <a
              href={hotelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block rounded-full bg-accent px-5 py-3 text-center font-medium text-white transition hover:opacity-90"
            >
              Więcej hoteli na Booking.com →
            </a>
          </div>
          <p className="px-1 text-xs text-muted">
            Ceny lotów odświeżamy co ~30 min, ceny hoteli co ~1 h. Ostateczne
            ceny sprawdzisz u dostawcy.
          </p>
        </aside>
      </div>
    </div>
  );
}

function LegSection({
  title,
  options,
}: {
  title: string;
  options: FlightOption[];
}) {
  return (
    <section>
      <h2 className="font-display mb-3 text-xl font-semibold">{title}</h2>
      {options.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted">
          Brak bezpośrednich lotów Ryanair / Wizz Air w tym terminie. Spróbuj
          innych dat na stronie linii.
        </p>
      ) : (
        <ul className="space-y-3">
          {options.map((o, i) => (
            <li
              key={`${o.airline}-${o.flightNumber ?? o.departure}-${i}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2 font-medium">
                  <AirlineBadge airline={o.airline} />
                  <span>
                    {formatDate(o.departure)}, {formatTime(o.departure)}
                    {o.arrival && ` → ${formatTime(o.arrival)}`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {o.origin} → {o.dest}
                  {o.flightNumber && ` · ${o.flightNumber}`}
                  {" · "}
                  {!o.stops
                    ? "bezpośredni"
                    : `${o.stops} ${o.stops === 1 ? "przesiadka" : "przesiadki"}`}
                </p>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-brand-dark">
                  {formatPrice(o.price, o.currency)}
                </div>
                <a
                  href={o.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-brand hover:underline"
                >
                  Rezerwuj →
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function HotelRow({ hotel, city }: { hotel: Hotel; city: string }) {
  const bookUrl =
    hotel.link ??
    `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(
      `${hotel.name} ${city}`,
    )}`;
  return (
    <li className="flex gap-3 rounded-xl border border-border p-2">
      {hotel.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={hotel.thumbnail}
          alt={hotel.name}
          loading="lazy"
          className="h-16 w-16 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div className="h-16 w-16 shrink-0 rounded-lg bg-background" />
      )}
      <div className="min-w-0 flex-1">
        <a
          href={bookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="line-clamp-2 text-sm font-medium hover:underline"
        >
          {hotel.name}
        </a>
        <p className="mt-0.5 text-xs text-muted">
          {hotel.stars ? "★".repeat(hotel.stars) + " · " : ""}
          {hotel.rating ? `${hotel.rating}/5` : "brak ocen"}
          {hotel.reviews ? ` (${hotel.reviews})` : ""}
        </p>
        {(hotel.totalLabel || hotel.perNightLabel) && (
          <p className="mt-0.5 text-sm font-semibold text-brand-dark">
            {hotel.totalLabel ?? hotel.perNightLabel}
            {hotel.totalLabel && (
              <span className="font-normal text-muted"> za pobyt</span>
            )}
          </p>
        )}
      </div>
    </li>
  );
}

function AirlineBadge({ airline }: { airline: string }) {
  const color =
    airline === "Wizz Air"
      ? "bg-fuchsia-100 text-fuchsia-700"
      : airline === "Ryanair"
        ? "bg-sky-100 text-sky-700"
        : "bg-slate-100 text-slate-700";
  return (
    <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${color}`}>
      {airline}
    </span>
  );
}
