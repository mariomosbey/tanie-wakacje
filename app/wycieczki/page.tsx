import Link from "next/link";
import { getTripProposals } from "@/app/lib/ryanair";
import { MAIN_PANEL_ORIGINS } from "@/app/lib/airports";
import { COUNTRIES, monthRange, upcomingMonths } from "@/app/lib/countries";
import { withCityImages } from "@/app/lib/images";
import { TripCard } from "@/app/components/TripCard";
import { nightsLabel } from "@/app/lib/format";

export const metadata = {
  title: "Propozycje wycieczek — tanie wakacje",
};

const STARS_LABEL: Record<string, string> = {
  "3": "hotel 3★ i więcej",
  "4": "hotel 4★ i więcej",
  "5": "tylko hotele 5★",
};

export default async function WycieczkiPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | undefined }>;
}) {
  const sp = await searchParams;
  const country = COUNTRIES.find((c) => c.code === sp.country);
  const month = upcomingMonths(12).find((m) => m.value === sp.month);
  const nights = Math.min(21, Math.max(1, Number(sp.nights) || 7));
  const stars = ["3", "4", "5"].includes(sp.stars ?? "") ? sp.stars! : "3";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        ← Strona główna
      </Link>
      <h1 className="font-display mt-2 text-3xl font-semibold">
        Propozycje wycieczek
      </h1>

      {!country || !month ? (
        <p className="mt-6 rounded-xl border border-border bg-card p-6 text-muted">
          Wybierz kraj i miesiąc na{" "}
          <Link href="/" className="text-brand hover:underline">
            stronie głównej
          </Link>
          .
        </p>
      ) : (
        <>
          <p className="mt-2 mb-8 text-muted">
            {country.namePl} · {month.label} · ok. {nightsLabel(nights)} ·{" "}
            {STARS_LABEL[stars]}. Ceny dotyczą lotów w obie strony; hotel
            wybierzesz na stronie wycieczki.
          </p>
          <Proposals
            countryCode={country.code}
            month={month.value}
            nights={nights}
            stars={Number(stars)}
          />
        </>
      )}
    </div>
  );
}

async function Proposals({
  countryCode,
  month,
  nights,
  stars,
}: {
  countryCode: string;
  month: string;
  nights: number;
  stars: number;
}) {
  const { start, end } = monthRange(month);

  let deals;
  try {
    deals = await getTripProposals({
      origins: MAIN_PANEL_ORIGINS,
      country: countryCode,
      monthStart: start,
      monthEnd: end,
      nights,
    });
  } catch {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Nie udało się pobrać propozycji. Spróbuj ponownie za chwilę.
      </p>
    );
  }

  if (!deals.length) {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Brak lotów do tego kraju w wybranym miesiącu przy tej długości pobytu.
        Spróbuj innego miesiąca lub innej liczby nocy.
      </p>
    );
  }

  const withImages = await withCityImages(deals);

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {withImages.map(({ deal, image }) => (
        <TripCard key={deal.id} deal={deal} image={image} stars={stars} />
      ))}
    </div>
  );
}
