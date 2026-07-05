// Polish airports served by Ryanair, used as the origins for "tanie wakacje".
// iataCode is what the Ryanair fare API expects.
export type PolishAirport = { iata: string; name: string; city: string };

export const POLISH_AIRPORTS: PolishAirport[] = [
  { iata: "WAW", name: "Warszawa Chopina", city: "Warszawa" },
  { iata: "WMI", name: "Warszawa Modlin", city: "Warszawa" },
  { iata: "KRK", name: "Kraków Balice", city: "Kraków" },
  { iata: "WRO", name: "Wrocław", city: "Wrocław" },
  { iata: "KTW", name: "Katowice Pyrzowice", city: "Katowice" },
  { iata: "GDN", name: "Gdańsk", city: "Gdańsk" },
  { iata: "POZ", name: "Poznań Ławica", city: "Poznań" },
  { iata: "RZE", name: "Rzeszów Jasionka", city: "Rzeszów" },
  { iata: "SZZ", name: "Szczecin Goleniów", city: "Szczecin" },
  { iata: "BZG", name: "Bydgoszcz", city: "Bydgoszcz" },
  { iata: "LCJ", name: "Łódź", city: "Łódź" },
  { iata: "LUZ", name: "Lublin", city: "Lublin" },
];

// A smaller set of the busiest Ryanair origins, used to populate the
// main panel quickly without hammering the API from every airport.
export const MAIN_PANEL_ORIGINS = ["WMI", "KRK", "WRO", "KTW", "GDN", "POZ"];

// Turn a 2-letter ISO country code into its flag emoji.
export function flagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length !== 2) return "🏳️";
  const cc = countryCode.toUpperCase();
  const base = 0x1f1e6;
  return String.fromCodePoint(
    base + (cc.charCodeAt(0) - 65),
    base + (cc.charCodeAt(1) - 65),
  );
}
