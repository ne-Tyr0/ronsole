import { base } from '../../site.js';
import { toys } from '../../lib/toys.js';

// Games point at their files with /games/<slug>/..., which only works as written at the root of a domain.
const rebase = (html) => html.replace(/(["'`(])\/games\//g, `$1${base}games/`);

// Counts the days in a row a game was really played (a tap or a key in it), for the sticker on its cartridge
const counted = (slug) => `<script>
{
  const mark = () => {
    removeEventListener('pointerdown', mark, true);
    removeEventListener('keydown', mark, true);
    try {
      const key = 'ronsole.played.${slug}';
      const day = (back) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv'); };
      const [last, n] = JSON.parse(localStorage.getItem(key)) ?? [];
      if (last !== day(0)) localStorage.setItem(key, JSON.stringify([day(0), last === day(1) ? n + 1 : 1]));
    } catch {}
  };
  addEventListener('pointerdown', mark, true);
  addEventListener('keydown', mark, true);
}
</script>`;

export function getStaticPaths() {
  return toys
    .filter((toy) => toy.html)
    .map((toy) => ({ params: { slug: toy.slug }, props: { html: rebase(toy.html) + counted(toy.slug) } }));
}

export function GET({ props }) {
  return new Response(props.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
