// A cartridge with a preview.webm plays it on its screen while the pointer or the keyboard is on it.
// Nothing is downloaded before that, and the label stays up until there is a picture to show.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

for (const video of document.querySelectorAll('.cart video')) {
  const game = video.closest('.game');
  let wanted = false, rest;

  const start = () => {
    if (wanted || calm.matches || navigator.connection?.saveData) return;
    wanted = true;
    video.currentTime = 0;
    video.play().catch(() => {});
  };
  const stop = () => {
    clearTimeout(rest);
    wanted = false;
    video.classList.remove('on');
    video.pause();
  };

  video.addEventListener('playing', () => video.classList.toggle('on', wanted));
  // Touch has no hover: there a tap opens the game, and the label is enough.
  game.addEventListener('pointerenter', (e) => {
    // Long enough that brushing past downloads nothing
    if (e.pointerType !== 'touch') rest = setTimeout(start, 140);
  });
  game.addEventListener('pointerleave', () => game.matches(':focus-visible') || stop());
  game.addEventListener('focus', () => game.matches(':focus-visible') && start());
  game.addEventListener('blur', () => game.matches(':hover') || stop());
}
