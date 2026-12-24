export interface Entry {
  url: string;
  title: string;
  map: string;
  section: string;
  text: string;
}

const STOPWORDS = new Set(['a', 'al', 'como', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'los', 'para', 'por', 'que', 'un', 'una', 'y']);

/** Minúsculas, sin acentos ni signos: «S.O.P.H.I.A.» queda en «sophia». */
export const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Secciones que contienen todas las palabras; pesa más el título que el mapa, y el mapa que el texto. */
export function search(entries: Entry[], query: string): Entry[] {
  const all = normalize(query).split(' ').filter(Boolean);
  const useful = all.filter((word) => !STOPWORDS.has(word));
  // Sin el plural, «bastones» también encuentra «bastón».
  const words = (useful.length ? useful : all).map((word) => (word.length > 4 ? word.replace(/e?s$/, '') : word));
  if (!words.length) return [];
  const has = (text: string, word: string) => ` ${text}`.includes(` ${word}`);

  return entries
    .map((entry) => {
      const [title, map] = [normalize(entry.title), normalize(entry.map)];
      const scores = words.map((w) => (has(title, w) ? 5 : 0) + (has(map, w) ? 3 : 0) + (has(entry.text, w) ? 1 : 0));
      return { entry, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry);
}
