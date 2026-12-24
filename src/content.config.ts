import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const maps = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/maps' }),
  schema: z
    .object({
    title: z.string(),
    order: z.number().int().positive(),
    game: z.enum(['Black Ops 3', 'Zombies Chronicles']),
    accent: z.string().regex(/^#[0-9a-f]{6}$/),
    summary: z.string(),
    quest: z.string(),
    players: z.string(),
    power: z.string(),
    pack: z.string(),
    // El id es lo que va después de "v=" en la dirección de YouTube.
    videos: z.array(z.object({ title: z.string(), id: z.string().regex(/^[\w-]{11}$/) })).default([]),
    // Esquema del mapa. La primera zona es el inicio; "at" es [columna, fila] y admite medias columnas.
    zones: z.array(z.object({ id: z.string().regex(/^[a-z0-9]+$/), name: z.string(), at: z.tuple([z.number(), z.number().int()]), text: z.string() })).min(2),
    // "a-b" es un paso a pie y "a~b", un transporte.
    paths: z.array(z.string().regex(/^[a-z0-9]+[-~][a-z0-9]+$/)),
    sources: z.array(z.object({ name: z.string(), url: z.url() })).min(2),
  })
    .superRefine(({ zones, paths }, ctx) => {
      const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
      const at = new Map(zones.map((zone) => [zone.id, zone.at]));
      if (at.size !== zones.length) fail('Hay zonas con el mismo id');
      const reached = new Set([zones[0]!.id]);
      const links = paths.map((path) => path.split(/[-~]/) as [string, string]);
      for (const _ of zones) for (const [a, b] of links) if (reached.has(a) || reached.has(b)) reached.add(a).add(b);
      for (const { id } of zones) if (!reached.has(id)) fail(`La zona ${id} no conecta con el inicio`);
      for (const [a, b] of links) {
        const [from, to] = [at.get(a), at.get(b)];
        if (!from || !to) {
          fail(`El paso ${a}-${b} usa una zona que no existe`);
          continue;
        }
        // Una línea que cruza la casilla de otra zona parecería conectar con ella.
        for (const { id, at: [x, y] } of zones) {
          if (id === a || id === b || (y - from[1]) * (y - to[1]) > 0) continue;
          const cross = from[1] === to[1] ? Math.min(Math.max(x, Math.min(from[0], to[0])), Math.max(from[0], to[0])) : from[0] + ((to[0] - from[0]) * (y - from[1])) / (to[1] - from[1]);
          if (Math.abs(cross - x) < 0.5) fail(`El paso ${a}-${b} atraviesa la zona ${id}`);
        }
      }
    }),
});

export const collections = { maps };
