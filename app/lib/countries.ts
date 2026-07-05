// Countries reachable with Ryanair/Wizz from Poland, with Polish names.
// Codes are ISO 3166-1 alpha-2 (lowercase) as used by Ryanair's
// arrivalCountryCode parameter.
export type Country = { code: string; namePl: string };

export const COUNTRIES: Country[] = [
  { code: "es", namePl: "Hiszpania" },
  { code: "it", namePl: "Włochy" },
  { code: "gr", namePl: "Grecja" },
  { code: "pt", namePl: "Portugalia" },
  { code: "hr", namePl: "Chorwacja" },
  { code: "fr", namePl: "Francja" },
  { code: "mt", namePl: "Malta" },
  { code: "cy", namePl: "Cypr" },
  { code: "bg", namePl: "Bułgaria" },
  { code: "al", namePl: "Albania" },
  { code: "me", namePl: "Czarnogóra" },
  { code: "gb", namePl: "Wielka Brytania" },
  { code: "ie", namePl: "Irlandia" },
  { code: "be", namePl: "Belgia" },
  { code: "nl", namePl: "Holandia" },
  { code: "de", namePl: "Niemcy" },
  { code: "at", namePl: "Austria" },
  { code: "se", namePl: "Szwecja" },
  { code: "dk", namePl: "Dania" },
  { code: "no", namePl: "Norwegia" },
  { code: "ro", namePl: "Rumunia" },
  { code: "hu", namePl: "Węgry" },
  { code: "ma", namePl: "Maroko" },
];

const MONTHS_PL = [
  "styczeń",
  "luty",
  "marzec",
  "kwiecień",
  "maj",
  "czerwiec",
  "lipiec",
  "sierpień",
  "wrzesień",
  "październik",
  "listopad",
  "grudzień",
];

export type MonthOption = { value: string; label: string }; // value: yyyy-mm

// The next `count` months starting from today's month.
export function upcomingMonths(count = 9): MonthOption[] {
  const out: MonthOption[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = 0; i < count; i++) {
    const y = d.getFullYear();
    const m = d.getMonth();
    out.push({
      value: `${y}-${String(m + 1).padStart(2, "0")}`,
      label: `${MONTHS_PL[m]} ${y}`,
    });
    d.setMonth(m + 1);
  }
  return out;
}

// First and last day of a yyyy-mm month as yyyy-mm-dd. If the month has
// already started, begin from tomorrow so we never ask for past dates.
export function monthRange(yyyyMm: string): { start: string; end: string } {
  const [y, m] = yyyyMm.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const last = new Date(Date.UTC(y, m, 0));
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const start = first < tomorrow ? tomorrow : first;
  return {
    start: start.toISOString().slice(0, 10),
    end: last.toISOString().slice(0, 10),
  };
}
