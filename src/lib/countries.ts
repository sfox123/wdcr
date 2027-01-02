/**
 * Country names with a point near the middle (latitude, longitude).
 * From github.com/mledoze/countries, Open Database Licence (ODbL) 1.0.
 */
const points: Array<[name: string, latitude: number, longitude: number]> = [
  ["Afghanistan", 33, 65],
  ["Albania", 41, 20],
  ["Algeria", 28, 3],
  ["Andorra", 42.5, 1.5],
  ["Angola", -12.5, 18.5],
  ["Antigua and Barbuda", 17.1, -61.8],
  ["Argentina", -34, -64],
  ["Armenia", 40, 45],
  ["Australia", -27, 133],
  ["Austria", 47.3, 13.3],
  ["Azerbaijan", 40.5, 47.5],
  ["Bahamas", 24.3, -76],
  ["Bahrain", 26, 50.6],
  ["Bangladesh", 24, 90],
  ["Barbados", 13.2, -59.5],
  ["Belarus", 53, 28],
  ["Belgium", 50.8, 4],
  ["Belize", 17.3, -88.7],
  ["Benin", 9.5, 2.3],
  ["Bhutan", 27.5, 90.5],
  ["Bolivia", -17, -65],
  ["Bosnia and Herzegovina", 44, 18],
  ["Botswana", -22, 24],
  ["Brazil", -10, -55],
  ["Brunei", 4.5, 114.7],
  ["Bulgaria", 43, 25],
  ["Burkina Faso", 13, -2],
  ["Burundi", -3.5, 30],
  ["Cambodia", 13, 105],
  ["Cameroon", 6, 12],
  ["Canada", 60, -95],
  ["Cape Verde", 16, -24],
  ["Central African Republic", 7, 21],
  ["Chad", 15, 19],
  ["Chile", -30, -71],
  ["China", 35, 105],
  ["Colombia", 4, -72],
  ["Comoros", -12.2, 44.3],
  ["Costa Rica", 10, -84],
  ["Croatia", 45.2, 15.5],
  ["Cuba", 21.5, -80],
  ["Cyprus", 35, 33],
  ["Czechia", 49.8, 15.5],
  ["Denmark", 56, 10],
  ["Djibouti", 11.5, 43],
  ["Dominica", 15.4, -61.3],
  ["Dominican Republic", 19, -70.7],
  ["DR Congo", 0, 25],
  ["Ecuador", -2, -77.5],
  ["Egypt", 27, 30],
  ["El Salvador", 13.8, -88.9],
  ["Equatorial Guinea", 2, 10],
  ["Eritrea", 15, 39],
  ["Estonia", 59, 26],
  ["Eswatini", -26.5, 31.5],
  ["Ethiopia", 8, 38],
  ["Fiji", -18, 175],
  ["Finland", 64, 26],
  ["France", 46, 2],
  ["Gabon", -1, 11.8],
  ["Gambia", 13.5, -16.6],
  ["Georgia", 42, 43.5],
  ["Germany", 51, 9],
  ["Ghana", 8, -2],
  ["Greece", 39, 22],
  ["Grenada", 12.1, -61.7],
  ["Guatemala", 15.5, -90.2],
  ["Guinea", 11, -10],
  ["Guinea-Bissau", 12, -15],
  ["Guyana", 5, -59],
  ["Haiti", 19, -72.4],
  ["Honduras", 15, -86.5],
  ["Hungary", 47, 20],
  ["Iceland", 65, -18],
  ["India", 20, 77],
  ["Indonesia", -5, 120],
  ["Iran", 32, 53],
  ["Iraq", 33, 44],
  ["Ireland", 53, -8],
  ["Israel", 31.5, 35.1],
  ["Italy", 42.8, 12.8],
  ["Ivory Coast", 8, -5],
  ["Jamaica", 18.3, -77.5],
  ["Japan", 36, 138],
  ["Jordan", 31, 36],
  ["Kazakhstan", 48, 68],
  ["Kenya", 1, 38],
  ["Kiribati", 1.4, 173],
  ["Kuwait", 29.5, 45.8],
  ["Kyrgyzstan", 41, 75],
  ["Laos", 18, 105],
  ["Latvia", 57, 25],
  ["Lebanon", 33.8, 35.8],
  ["Lesotho", -29.5, 28.5],
  ["Liberia", 6.5, -9.5],
  ["Libya", 25, 17],
  ["Liechtenstein", 47.3, 9.5],
  ["Lithuania", 56, 24],
  ["Luxembourg", 49.8, 6.2],
  ["Madagascar", -20, 47],
  ["Malawi", -13.5, 34],
  ["Malaysia", 2.5, 112.5],
  ["Maldives", 3.3, 73],
  ["Mali", 17, -4],
  ["Malta", 35.8, 14.6],
  ["Marshall Islands", 9, 168],
  ["Mauritania", 20, -12],
  ["Mauritius", -20.3, 57.6],
  ["Mexico", 23, -102],
  ["Micronesia", 6.9, 158.3],
  ["Moldova", 47, 29],
  ["Monaco", 43.7, 7.4],
  ["Mongolia", 46, 105],
  ["Montenegro", 42.5, 19.3],
  ["Morocco", 32, -5],
  ["Mozambique", -18.2, 35],
  ["Myanmar", 22, 98],
  ["Namibia", -22, 17],
  ["Nauru", -0.5, 166.9],
  ["Nepal", 28, 84],
  ["Netherlands", 52.5, 5.8],
  ["New Zealand", -41, 174],
  ["Nicaragua", 13, -85],
  ["Niger", 16, 8],
  ["Nigeria", 10, 8],
  ["North Korea", 40, 127],
  ["North Macedonia", 41.8, 22],
  ["Norway", 62, 10],
  ["Oman", 21, 57],
  ["Pakistan", 30, 70],
  ["Palau", 7.5, 134.5],
  ["Palestine", 31.9, 35.2],
  ["Panama", 9, -80],
  ["Papua New Guinea", -6, 147],
  ["Paraguay", -23, -58],
  ["Peru", -10, -76],
  ["Philippines", 13, 122],
  ["Poland", 52, 20],
  ["Portugal", 39.5, -8],
  ["Qatar", 25.5, 51.3],
  ["Republic of the Congo", -1, 15],
  ["Romania", 46, 25],
  ["Russia", 60, 100],
  ["Rwanda", -2, 30],
  ["Saint Kitts and Nevis", 17.3, -62.7],
  ["Saint Lucia", 13.9, -61],
  ["Saint Vincent and the Grenadines", 13.3, -61.2],
  ["Samoa", -13.6, -172.3],
  ["San Marino", 43.8, 12.4],
  ["São Tomé and Príncipe", 1, 7],
  ["Saudi Arabia", 25, 45],
  ["Senegal", 14, -14],
  ["Serbia", 44, 21],
  ["Seychelles", -4.6, 55.7],
  ["Sierra Leone", 8.5, -11.5],
  ["Singapore", 1.4, 103.8],
  ["Slovakia", 48.7, 19.5],
  ["Slovenia", 46.1, 14.8],
  ["Solomon Islands", -8, 159],
  ["Somalia", 10, 49],
  ["South Africa", -29, 24],
  ["South Korea", 37, 127.5],
  ["South Sudan", 7, 30],
  ["Spain", 40, -4],
  ["Sri Lanka", 7, 81],
  ["Sudan", 15, 30],
  ["Suriname", 4, -56],
  ["Sweden", 62, 15],
  ["Switzerland", 47, 8],
  ["Syria", 35, 38],
  ["Tajikistan", 39, 71],
  ["Tanzania", -6, 35],
  ["Thailand", 15, 100],
  ["Timor-Leste", -8.8, 125.9],
  ["Togo", 8, 1.2],
  ["Tonga", -20, -175],
  ["Trinidad and Tobago", 11, -61],
  ["Tunisia", 34, 9],
  ["Türkiye", 39, 35],
  ["Turkmenistan", 40, 60],
  ["Tuvalu", -8, 178],
  ["Uganda", 1, 32],
  ["Ukraine", 49, 32],
  ["United Arab Emirates", 24, 54],
  ["United Kingdom", 54, -2],
  ["United States", 38, -97],
  ["Uruguay", -33, -56],
  ["Uzbekistan", 41, 64],
  ["Vanuatu", -16, 167],
  ["Vatican City", 41.9, 12.5],
  ["Venezuela", 8, -66],
  ["Vietnam", 16.2, 107.8],
  ["Yemen", 15, 48],
  ["Zambia", -15, 30],
  ["Zimbabwe", -20, 30],
];

export const countryNames = points.map(([name]) => name);

/** Size of public/world.svg: 84 degrees north to 58 degrees south. */
export const MAP = { width: 1000, height: 394 };

/** Where a country sits on public/world.svg. */
export function mapPoint(country: string): { x: number; y: number } | null {
  const point = points.find(([name]) => name === country);
  return (
    (point && {
      x: ((point[2] + 180) / 360) * MAP.width,
      y: ((84 - point[1]) / 360) * MAP.width,
    }) ??
    null
  );
}

const longestFirst = [...countryNames].sort((a, b) => b.length - a.length);

/** The chosen countries, or else any named in a place someone typed. */
export function countriesOf(project: {
  countries?: string[];
  location?: string;
}): string[] {
  if (project.countries?.length) return project.countries;
  let place = ` ${(project.location ?? "").toLowerCase()} `;
  const found: string[] = [];
  for (const name of longestFirst) {
    const at = place.search(
      new RegExp(
        `(?<![\\p{L}-])${name.toLowerCase().replace(/[.()]/g, "\\$&")}(?![\\p{L}-])`,
        "u",
      ),
    );
    if (at < 0) continue;
    found.push(name);
    // "Papua New Guinea" must not also count as "Guinea".
    place = `${place.slice(0, at)}#${place.slice(at + name.length)}`;
  }
  return found.sort();
}

/** "Anuradhapura, Sri Lanka" */
export function placeOf(project: {
  countries?: string[];
  location?: string;
}): string {
  const place = project.location ?? "";
  const missing = (project.countries ?? []).filter(
    (name) => !place.toLowerCase().includes(name.toLowerCase()),
  );
  return [place, ...missing].filter(Boolean).join(", ");
}
