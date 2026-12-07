// Landing: klik w przycisk menu -> reszta znika, zapamiętujemy pozycję przycisku i otwieramy podstronę.
// Na podstronie tytuł (ten sam zielony przycisk) startuje z tej pozycji i podjeżdża na miejsce
// (js/main.js -> flyInTitle). Dzięki temu animacja dzieje się już na podstronie.
export const FLY_KEY = 'menuFly';
const FADE_MS = 160;

const landing = document.querySelector('.landing');
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let busy = false;

document.querySelectorAll('.landing .menu-btn').forEach((link) => {
  link.addEventListener('click', (e) => {
    // nowa karta / okno: zostaw przeglądarce
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (reduceMotion() || !landing) return;
    e.preventDefault();
    if (busy) return;
    busy = true;

    link.closest('li').classList.add('is-chosen');
    link.blur();
    const r = link.getBoundingClientRect();
    try {
      sessionStorage.setItem(FLY_KEY, JSON.stringify({
        page: new URL(link.href).pathname.split('/').pop(),
        left: r.left, top: r.top, width: r.width, height: r.height,
        t: Date.now(),
      }));
    } catch { /* prywatny tryb bez storage: po prostu bez animacji */ }

    landing.classList.add('is-leaving');
    setTimeout(() => { window.location.href = link.href; }, FADE_MS);
  });
});

// powrót przyciskiem "wstecz" (bfcache): przywróć landing do stanu wyjściowego
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  busy = false;
  landing?.classList.remove('is-leaving');
  document.querySelectorAll('.menu li.is-chosen').forEach((li) => li.classList.remove('is-chosen'));
});
