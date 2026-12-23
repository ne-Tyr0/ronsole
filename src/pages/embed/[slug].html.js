import { toys } from '../../lib/toys.js';

export function getStaticPaths() {
  return toys
    .filter((toy) => toy.html)
    .map((toy) => ({ params: { slug: toy.slug }, props: { html: toy.html } }));
}

export function GET({ props }) {
  return new Response(props.html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
