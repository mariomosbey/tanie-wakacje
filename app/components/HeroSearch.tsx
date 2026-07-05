"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { POLISH_AIRPORTS } from "@/app/lib/airports";
import { COUNTRIES, upcomingMonths } from "@/app/lib/countries";
import { hotelSearchUrl } from "@/app/lib/booking";
import { HERO_FLIGHTS, HERO_HOTELS, HERO_TRIPS } from "@/app/lib/images";

type Mode = "loty" | "hotele" | "wycieczki";

const MONTH_OPTIONS = upcomingMonths(9);

export function HeroSearch() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("loty");

  // Flights
  const [origin, setOrigin] = useState("WMI");
  const [destination, setDestination] = useState("");
  const [outFrom, setOutFrom] = useState("");
  const [outTo, setOutTo] = useState("");

  // Hotels
  const [city, setCity] = useState("");
  const [checkin, setCheckin] = useState("");
  const [nights, setNights] = useState("5");

  // Proposed trips
  const [tripCountry, setTripCountry] = useState("es");
  const [tripMonth, setTripMonth] = useState(MONTH_OPTIONS[0]?.value ?? "");
  const [tripNights, setTripNights] = useState("7");
  const [tripStars, setTripStars] = useState("3");

  function submitFlights(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams({ origin, type: "round" });
    if (destination.trim()) p.set("destination", destination.trim().toUpperCase());
    if (outFrom) p.set("outFrom", outFrom);
    if (outTo) p.set("outTo", outTo);
    router.push(`/loty?${p.toString()}`);
  }

  function submitHotels(e: React.FormEvent) {
    e.preventDefault();
    if (!city.trim() || !checkin) return;
    const n = Math.max(1, Number(nights) || 1);
    const checkout = new Date(checkin);
    checkout.setDate(checkout.getDate() + n);
    const url = hotelSearchUrl(city.trim(), checkin, checkout.toISOString());
    window.open(url, "_blank", "noopener");
  }

  function submitTrips(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams({
      country: tripCountry,
      month: tripMonth,
      nights: tripNights,
      stars: tripStars,
    });
    router.push(`/wycieczki?${p.toString()}`);
  }

  const bg =
    mode === "loty" ? HERO_FLIGHTS : mode === "hotele" ? HERO_HOTELS : HERO_TRIPS;

  return (
    <section
      className="relative flex min-h-[88vh] flex-col"
      style={{
        backgroundImage: `url(${bg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="hero-overlay absolute inset-0" />

      <div className="relative z-10 flex flex-1 flex-col">
        <Link
          href="/"
          className="font-display px-6 py-6 text-2xl font-semibold tracking-tight text-white"
        >
          tanie wakacje
        </Link>

        <div className="flex flex-1 flex-col items-center justify-center px-4 pb-16 text-center">
          <h1 className="font-display max-w-3xl text-4xl font-semibold leading-tight text-white drop-shadow sm:text-6xl">
            Twoje tanie wakacje zaczynają się tutaj
          </h1>
          <p className="mt-4 max-w-xl text-white/90 drop-shadow">
            Najtańsze loty z Polski, hotele i gotowe wycieczki w jednym miejscu.
          </p>

          <div className="mt-8 w-full max-w-3xl rounded-2xl bg-white/95 p-5 text-left shadow-2xl backdrop-blur sm:p-6">
            {/* Toggle */}
            <div className="mb-5 inline-flex flex-wrap rounded-full bg-background p-1">
              <ToggleBtn active={mode === "loty"} onClick={() => setMode("loty")}>
                ✈️ Loty
              </ToggleBtn>
              <ToggleBtn active={mode === "hotele"} onClick={() => setMode("hotele")}>
                🏨 Hotele
              </ToggleBtn>
              <ToggleBtn
                active={mode === "wycieczki"}
                onClick={() => setMode("wycieczki")}
              >
                🌴 Wycieczki
              </ToggleBtn>
            </div>

            {mode === "loty" && (
              <form
                onSubmit={submitFlights}
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <Field label="Skąd">
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="input"
                  >
                    {POLISH_AIRPORTS.map((a) => (
                      <option key={a.iata} value={a.iata}>
                        {a.city} ({a.iata})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Dokąd (opcjonalnie)">
                  <input
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="dowolny — lub kod, np. BCN"
                    maxLength={3}
                    className="input uppercase"
                  />
                </Field>
                <Field label="Wylot od">
                  <input
                    type="date"
                    value={outFrom}
                    onChange={(e) => setOutFrom(e.target.value)}
                    className="input"
                  />
                </Field>
                <Field label="Wylot do">
                  <input
                    type="date"
                    value={outTo}
                    onChange={(e) => setOutTo(e.target.value)}
                    className="input"
                  />
                </Field>
                <div className="sm:col-span-2 lg:col-span-4">
                  <SubmitBtn>Szukaj lotów</SubmitBtn>
                </div>
              </form>
            )}

            {mode === "hotele" && (
              <form
                onSubmit={submitHotels}
                className="grid gap-3 sm:grid-cols-3"
              >
                <Field label="Dokąd">
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="np. Barcelona"
                    className="input"
                  />
                </Field>
                <Field label="Zameldowanie">
                  <input
                    type="date"
                    value={checkin}
                    onChange={(e) => setCheckin(e.target.value)}
                    className="input"
                  />
                </Field>
                <Field label="Liczba nocy">
                  <input
                    type="number"
                    min={1}
                    value={nights}
                    onChange={(e) => setNights(e.target.value)}
                    className="input"
                  />
                </Field>
                <div className="sm:col-span-3">
                  <SubmitBtn>Szukaj hoteli (3–5★)</SubmitBtn>
                </div>
              </form>
            )}

            {mode === "wycieczki" && (
              <form
                onSubmit={submitTrips}
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <Field label="Kraj">
                  <select
                    value={tripCountry}
                    onChange={(e) => setTripCountry(e.target.value)}
                    className="input"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.namePl}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Miesiąc">
                  <select
                    value={tripMonth}
                    onChange={(e) => setTripMonth(e.target.value)}
                    className="input"
                  >
                    {MONTH_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Liczba nocy">
                  <input
                    type="number"
                    min={1}
                    max={21}
                    value={tripNights}
                    onChange={(e) => setTripNights(e.target.value)}
                    className="input"
                  />
                </Field>
                <Field label="Standard hotelu">
                  <select
                    value={tripStars}
                    onChange={(e) => setTripStars(e.target.value)}
                    className="input"
                  >
                    <option value="3">3★ i więcej</option>
                    <option value="4">4★ i więcej</option>
                    <option value="5">tylko 5★</option>
                  </select>
                </Field>
                <div className="sm:col-span-2 lg:col-span-4">
                  <SubmitBtn>Pokaż propozycje wycieczek</SubmitBtn>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ToggleBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-5 py-2 text-sm font-medium transition ${
        active ? "bg-brand text-white shadow-sm" : "text-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function SubmitBtn({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="w-full rounded-full bg-brand px-6 py-3 font-medium text-white shadow-sm transition hover:bg-brand-dark sm:w-auto"
    >
      {children}
    </button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
