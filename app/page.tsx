import { Suspense } from "react";
import { getMainPanelDeals } from "@/app/lib/ryanair";
import { MAIN_PANEL_ORIGINS } from "@/app/lib/airports";
import { withCityImages } from "@/app/lib/images";
import { HeroSearch } from "@/app/components/HeroSearch";
import { TripCard } from "@/app/components/TripCard";

export const revalidate = 1800;

export default function Home() {
  return (
    <div>
      <HeroSearch />

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-display mb-2 text-3xl font-semibold">
          Tanie wyjazdy
        </h2>
        <p className="mb-8 text-muted">
          Najlepsze okazje z polskich lotnisk — kliknij, aby zobaczyć loty i
          hotel.
        </p>
        <Suspense fallback={<TripsSkeleton />}>
          <Trips />
        </Suspense>
      </section>
    </div>
  );
}

async function Trips() {
  let deals;
  try {
    deals = await getMainPanelDeals(MAIN_PANEL_ORIGINS, 12);
  } catch {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Nie udało się teraz pobrać okazji. Odśwież stronę za chwilę.
      </p>
    );
  }

  if (!deals.length) {
    return (
      <p className="rounded-xl border border-border bg-card p-6 text-muted">
        Brak okazji na teraz — zajrzyj później.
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

function TripsSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-2xl border border-border bg-card"
        />
      ))}
    </div>
  );
}
