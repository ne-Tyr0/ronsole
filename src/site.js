// The folder the site is served from, ending in a slash: '/' on its own domain. Start every link with it.
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const site = {
  // The drawn name is src/components/Wordmark.astro; this one is for titles and screen readers
  name: 'Ronsole',
  tagline: "Small games. Pick a cartridge.",
};
