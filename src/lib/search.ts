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

/** Otras formas de llamar a lo mismo, ya normalizadas, y cómo aparece en la guía. */
const ALIASES: Record<string, string> = {
  'juggernaut': 'juggernog',
  'mark 2': 'mark ii',
  'mark2': 'mark ii',
  'mk 2': 'mark ii',
  'mk2': 'mark ii',
  'pap': 'pack a punch',
  'packapunch': 'pack a punch',
  'doble tap': 'double tap',
  'staminup': 'stamin up',
  'mulekick': 'mule kick',
  'raygun': 'ray gun',
  'thunder gun': 'thundergun',
  'mystery box': 'caja misteriosa',
  'electricidad': 'energia',
  'power': 'energia',
  'fire staff': 'baston fuego',
  'ice staff': 'baston hielo',
  'lightning staff': 'baston rayo',
  'wind staff': 'baston viento',
  'staff': 'baston',
  'staffs': 'baston',
  'bows': 'bow',
};
// Primero las más largas: «ice staff» antes que «staff».
const ALIAS = new RegExp(`\\b(${Object.keys(ALIASES).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');

const has = (text: string, word: string) => ` ${text}`.includes(` ${word}`);

/** Letras que hay que cambiar, quitar, añadir o intercambiar para que «word» sea el principio de «target». */
function distance(word: string, target: string): number {
  let before: number[] = [];
  let last = Array.from({ length: target.length + 1 }, (_, j) => j);
  for (let i = 1; i <= word.length; i++) {
    const row = [i];
    for (let j = 1; j <= target.length; j++) {
      const swap = i > 1 && j > 1 && word[i - 1] === target[j - 2] && word[i - 2] === target[j - 1];
      row[j] = Math.min(
        last[j]! + 1,
        row[j - 1]! + 1,
        last[j - 1]! + (word[i - 1] === target[j - 1] ? 0 : 1),
        swap ? before[j - 2]! + 1 : Infinity,
      );
    }
    [before, last] = [last, row];
  }
  return Math.min(...last);
}

const vocabularies = new WeakMap<Entry[], string[]>();
function vocabulary(entries: Entry[]): string[] {
  let words = vocabularies.get(entries);
  if (!words) {
    words = [...new Set(entries.flatMap((e) => `${normalize(e.title)} ${normalize(e.map)} ${e.text}`.split(' ')))];
    vocabularies.set(entries, words);
  }
  return words;
}

/** La palabra tal cual si está en la guía; si no, las más parecidas con la misma inicial. */
function variants(entries: Entry[], word: string): string[] {
  const known = vocabulary(entries);
  if (word.length < 4 || known.some((other) => other.startsWith(word))) return [word];
  const near = known.filter((other) => other[0] === word[0]).map((other) => ({ other, far: distance(word, other) }));
  const best = Math.min(...near.map(({ far }) => far));
  return best > (word.length < 8 ? 1 : 2) ? [word] : near.filter(({ far }) => far === best).map(({ other }) => other);
}

/** Secciones que contienen todas las palabras; pesa más el título que el mapa, y el mapa que el texto. */
export function search(entries: Entry[], query: string): Entry[] {
  const all = normalize(query).replace(ALIAS, (name) => ALIASES[name]!).split(' ').filter(Boolean);
  const useful = all.filter((word) => !STOPWORDS.has(word));
  // Sin el plural, «bastones» también encuentra «bastón».
  const words = (useful.length ? useful : all).map((word) => (word.length > 4 ? word.replace(/e?s$/, '') : word));
  if (!words.length) return [];
  const options = words.map((word) => variants(entries, word));

  return entries
    .map((entry) => {
      const [title, map] = [normalize(entry.title), normalize(entry.map)];
      const scores = options.map((same) => {
        const found = (text: string) => same.some((word) => has(text, word));
        return (found(title) ? 5 : 0) + (found(map) ? 3 : 0) + (found(entry.text) ? 1 : 0);
      });
      return { entry, score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ entry }) => entry);
}
