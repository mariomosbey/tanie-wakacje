import { NextRequest, NextResponse } from "next/server";
import { searchRoundTrip, searchOneWay } from "@/app/lib/ryanair";

// GET /api/flights?origin=KRK&destination=&type=round&outFrom=&outTo=&
//   inFrom=&inTo=&durationFrom=&durationTo=&priceMax=
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const origin = q.get("origin");
  if (!origin) {
    return NextResponse.json({ error: "Wybierz lotnisko wylotu." }, { status: 400 });
  }

  const type = q.get("type") ?? "round";
  const destination = q.get("destination") || undefined;
  const priceMax = q.get("priceMax") ? Number(q.get("priceMax")) : undefined;

  try {
    const deals =
      type === "oneway"
        ? await searchOneWay({
            origin,
            destination,
            outFrom: q.get("outFrom") || undefined,
            outTo: q.get("outTo") || undefined,
            priceMax,
            limit: 40,
          })
        : await searchRoundTrip({
            origin,
            destination,
            outFrom: q.get("outFrom") || undefined,
            outTo: q.get("outTo") || undefined,
            inFrom: q.get("inFrom") || undefined,
            inTo: q.get("inTo") || undefined,
            durationFrom: q.get("durationFrom") ? Number(q.get("durationFrom")) : undefined,
            durationTo: q.get("durationTo") ? Number(q.get("durationTo")) : undefined,
            priceMax,
            limit: 40,
          });

    deals.sort((a, b) => a.totalPrice - b.totalPrice);
    return NextResponse.json({ deals });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Nie udało się pobrać lotów. Spróbuj ponownie za chwilę." },
      { status: 502 },
    );
  }
}
