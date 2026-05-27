export type Country = {
  name: string;
  code: string;
  flag: string;
};

export const countries: Country[] = [
  { name: "Algeria", code: "DZ", flag: "🇩🇿" },
  { name: "Argentina", code: "AR", flag: "🇦🇷" },
  { name: "Australia", code: "AU", flag: "🇦🇺" },
  { name: "Brazil", code: "BR", flag: "🇧🇷" },
  { name: "Canada", code: "CA", flag: "🇨🇦" },
  { name: "Egypt", code: "EG", flag: "🇪🇬" },
  { name: "France", code: "FR", flag: "🇫🇷" },
  { name: "Germany", code: "DE", flag: "🇩🇪" },
  { name: "Italy", code: "IT", flag: "🇮🇹" },
  { name: "Japan", code: "JP", flag: "🇯🇵" },
  { name: "Morocco", code: "MA", flag: "🇲🇦" },
  { name: "Portugal", code: "PT", flag: "🇵🇹" },
  { name: "Saudi Arabia", code: "SA", flag: "🇸🇦" },
  { name: "Spain", code: "ES", flag: "🇪🇸" },
  { name: "United Kingdom", code: "GB", flag: "🇬🇧" },
  { name: "United States", code: "US", flag: "🇺🇸" },
];

export function getCountryFlag(countryName: string): string {
  const c = countries.find(x => x.name.toLowerCase() === countryName.toLowerCase());
  return c ? c.flag : "🌐";
}
