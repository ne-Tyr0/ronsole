// The line on the cartridge's sticker: the smallest average miss over a whole run, in seconds
export default () => {
  const miss = localStorage.getItem('stop-at-ten.best');
  return miss && `Best ${(+miss).toFixed(2)}s off`;
};
