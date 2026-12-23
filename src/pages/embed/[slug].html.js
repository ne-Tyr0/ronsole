import { base } from '../../site.js';
import { toys } from '../../lib/toys.js';

// Games point at their files with /games/<slug>/..., which only works as written at the root of a domain.
const rebase = (html) => html.replace(/(["'`(])\/games\//g, `$1${base}games/`);

export function getStaticPaths() {
  return toys
    .filter((toy) => toy.html)
    .map((toy) => ({ params: { slug: toy.slug }, props: { html: rebase(toy.html) } }));
}

export function GET({ props }) {
  return new Response(props.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
