import { lazy, Suspense } from 'react';

const modules = import.meta.glob('../games/*/Game.{jsx,tsx}');
const toys = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [path.split('/').at(-2), lazy(load)]),
);

export default function ReactToy({ slug }) {
  const Game = toys[slug];
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Game />
    </Suspense>
  );
}
