import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const maps = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/maps' }),
  schema: z.object({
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
    sources: z.array(z.object({ name: z.string(), url: z.url() })).min(2),
  }),
});

export const collections = { maps };
