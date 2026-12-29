// The line on the cartridge's sticker: maps with a best time, saved as thwip.best.<mode>.<map>
export default () => {
  const cleared = Object.keys(localStorage).filter((key) => /^thwip\.best\.[^.]+\.[^.]+$/.test(key)).length;
  return cleared && `${cleared} cleared`;
};
