import { getCollection, render } from 'astro:content';
import { normalize, type Entry } from '../lib/search';

const base = `${import.meta.env.BASE_URL}/`.replace('//', '/');
const wordsOf = (text: string) => [...new Set(normalize(text.replace(/<[^>]+>|!\[.*?\]\(.*?\)/g, ' ')).split(' '))].join(' ');

export async function GET() {
  const maps = (await getCollection('maps')).sort((a, b) => a.data.order - b.data.order);
  const entries: Entry[] = [];

  for (const map of maps) {
    const { id, data, body = '' } = map;
    const url = `${base}mapas/${id}/`;
    const { headings } = await render(map);
    entries.push({ url, title: data.title, map: data.title, section: data.game, text: wordsOf([data.summary, data.quest, data.power, data.pack].join(' ')) });

    entries.push({ url: `${url}#zonas`, title: 'Zonas del mapa', map: data.title, section: data.game, text: wordsOf(data.zones.map((zone) => `${zone.name} ${zone.text}`).join(' ')) });

    const texts = body.split(/^#{2,3} .*$/m).slice(1);
    let section = '';
    headings.filter((h) => h.depth <= 3).forEach((h, i) => {
      if (h.depth === 2) section = h.text;
      entries.push({ url: `${url}#${h.slug}`, title: h.text, map: data.title, section, text: wordsOf(texts[i]) });
    });
  }
  return Response.json(entries);
}
