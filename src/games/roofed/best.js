// The line on the cartridge's sticker: stars won, three to a club. The save keeps each club's three as bits.
export default () => {
  const won = JSON.parse(localStorage.getItem('roofed.league'))?.stars ?? {};
  const stars = Object.values(won).reduce((all, bits) => all + bits.toString(2).replaceAll('0', '').length, 0);
  return stars && `★ ${stars} of 90`;
};
