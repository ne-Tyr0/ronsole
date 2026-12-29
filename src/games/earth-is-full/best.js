// The line on the cartridge's sticker, read from the game's own save
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export default () => {
  const best = JSON.parse(localStorage.getItem('earth-is-full'))?.best;
  return best && `Best ${short.format(best)}`;
};
