import Link from "next/link";
import { searchRoundTrip } from "@/app/lib/ryanair";
import { POLISH_AIRPORTS } from "@/app/lib/airports";
import { withCityImages } from "@/app/lib/images";
import { TripCard } from "@/app/components/TripCard";

export const metadata = {
  title: "Wyniki lotów — tanie wakacje",
};

function airportLabel(iata: string): string {
  const a = POLISH_AIRPORTS.find((x) => x.iata === iata);
  return a ? `${a.city} (${a.iata})` : iata;
}

export default async function LotyPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | undefined }>;
}) {
  const sp = await searchParams;
  const origin = sp.origin;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        ← Strona główna
      </Link>
      <h1 className="font-display mt-2 text-3xl font-semibold">Znalezione loty</h1>

      {!origin ? (
        <p className="mt-6 rounded-xl border border-border bg-card p-6 text-muted">
          Rozpocznij wyszukiwanie na{" "}
          <Link href="/" className="text-brand hover:underline">
            stronie głównej
          </Link>
          .
        </p>
      ) : (
        <>
          <p className="mt-2 mb-8 text-muted">
            Wylot z {airportLabel(origin)}
            {sp.destination ? ` do ${sp.destination}` : " — dowolny kierunek"}.
            Kliknij ofertę, aby zobaczyć loty (Ryanair i Wizz Air) oraz hotel.
          </p>
          <Results
            origin={origin}
            destination={sp.destination}
            outFrom={sp.outFrom}
            outTo={sp.outTo}
          />
        </>
      )}
    </div>
  );
}

async function Results({
  origin,
  destination,
  outFrom,
  outTo,
}: {
  origin: string;
  destination?: string;
  outFrom?: string;
  outTo?: string;
}) {
  let deals;
  try {
    deals = await searchRoundTrip({
      origin,
      destination,
      outFrom,
      outTo,
      limit: 20,
    });
  } catch {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Nie udało się pobrać lotów. Spróbuj ponownie za chwilę.
      </p>
    );
  }

  deals.sort((a, b) => a.totalPrice - b.totalPrice);

  if (!deals.length) {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Brak lotów w obie strony dla tych kryteriów. Spróbuj innego lotniska lub
        szerszego zakresu dat.
      </p>
    );
  }

  const withImages = await withCityImages(deals);

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {withImages.map(({ deal, image }) => (
        <TripCard key={deal.id} deal={deal} image={image} />
      ))}
    </div>
  );
}
