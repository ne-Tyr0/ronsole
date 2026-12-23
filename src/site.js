// Change the name here and every page follows, flip board included.
// The folder the site is served from, ending in a slash: '/' on its own domain. Start every link with it.
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const site = {
  name: 'Ronsole',
  // The first letters of the name shown in the games' colours on the flip board: RONsole
  highlight: 3,
  tagline: "Small games for a console that doesn't exist.",
  // Sample cartridges fill the shelf while developing. Set to true to show them on the public site too.
  showSamples: import.meta.env.DEV,
};
