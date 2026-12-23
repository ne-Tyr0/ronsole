// A cartridge with a preview.webm plays it on its label while the pointer or the keyboard is on it.
// Nothing is downloaded before that, and the label stays up until there is a picture to show.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

for (const video of document.querySelectorAll('.cart video')) {
  const cart = video.closest('.cart');
  const bay = video.closest('.bay');
  let wanted = false;

  const start = () => {
    if (wanted || calm.matches || navigator.connection?.saveData) return;
    wanted = true;
    video.currentTime = 0;
    video.play().catch(() => {});
  };
  const stop = () => {
    wanted = false;
    video.classList.remove('on');
    video.pause();
  };

  video.addEventListener('playing', () => video.classList.toggle('on', wanted));
  // Touch has no hover: there a tap opens the game, and the label is enough.
  bay.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && start());
  bay.addEventListener('pointerleave', () => cart.matches(':focus-visible') || stop());
  cart.addEventListener('focus', () => cart.matches(':focus-visible') && start());
  cart.addEventListener('blur', () => bay.matches(':hover') || stop());
}
