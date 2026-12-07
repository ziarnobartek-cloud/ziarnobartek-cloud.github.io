// Wspólny kod dla wszystkich stron: header, menu podstron, język, dźwięki.
import { applyLang, getLang, setLang } from './i18n.js';
import { initAudioUnlock, playClick } from './sfx.js';

const ICONS = {
  // avatar i AI: bez zewnętrznego okręgu (rysuje go CSS .ring), zawartość przycięta do kółka
  avatar: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-linecap="round">
      <defs><clipPath id="clip-avatar"><circle cx="50" cy="50" r="50"/></clipPath></defs>
      <g clip-path="url(#clip-avatar)">
        <circle cx="50" cy="38" r="17"/>
        <path d="M16 100c3-20 17-32 34-32s31 12 34 32"/>
      </g>
    </svg>`,
  flagPL: `<svg viewBox="0 0 60 36"><rect x="2" y="2" width="56" height="32" fill="#fff" stroke="currentColor" stroke-width="3"/><rect x="2" y="18" width="56" height="16" fill="currentColor"/></svg>`,
  flagEN: `<svg viewBox="0 0 60 36">
      <defs><clipPath id="uk-clip"><rect x="2" y="2" width="56" height="32"/></clipPath></defs>
      <g clip-path="url(#uk-clip)">
        <rect x="0" y="0" width="60" height="36" fill="currentColor"/>
        <path d="M0 0L60 36M60 0L0 36" stroke="#fff" stroke-width="8"/>
        <path d="M0 0L60 36M60 0L0 36" stroke="currentColor" stroke-width="3"/>
        <path d="M30 0V36M0 18H60" stroke="#fff" stroke-width="12"/>
        <path d="M30 0V36M0 18H60" stroke="currentColor" stroke-width="6"/>
      </g>
      <rect x="2" y="2" width="56" height="32" fill="none" stroke="currentColor" stroke-width="3"/>
    </svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>`,
  noAI: `<svg viewBox="0 0 100 100">
      <defs><clipPath id="clip-noai"><circle cx="50" cy="50" r="50"/></clipPath></defs>
      <text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-family="DM Sans, Arial, sans-serif" font-weight="600" font-size="46" fill="currentColor">AI</text>
      <path d="M0 0L100 100" stroke="currentColor" clip-path="url(#clip-noai)"/>
    </svg>`,
};

const PAGES = [
  { href: 'o-mnie.html', key: 'nav.about' },
  { href: 'projekty.html', key: 'nav.projects' },
  { href: 'rysunki.html', key: 'nav.drawings' },
  { href: 'kontakt.html', key: 'nav.contact' },
];

function renderHeader() {
  const el = document.getElementById('site-header');
  if (!el) return;
  el.classList.add('site-header');
  el.innerHTML = `
    <a class="avatar ring" href="o-mnie.html" data-i18n-attr="aria-label:nav.about">${ICONS.avatar}</a>
    <a class="brand" href="index.html">
      <p class="brand-name">Bartłomiej Ziarno</p>
      <p class="brand-role" data-i18n="role"></p>
    </a>
    <div class="lang">
      <button class="flag" data-lang="pl" data-sfx data-i18n-attr="data-tip:lang.pl.tip;aria-label:lang.pl.tip">${ICONS.flagPL}</button>
      <button class="flag" data-lang="en" data-sfx data-i18n-attr="data-tip:lang.en.tip;aria-label:lang.en.tip">${ICONS.flagEN}</button>
    </div>`;

  el.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
}

// znaczek "no AI" tylko tam, gdzie są prace (projekty, rysunki)
const NO_AI_PAGES = ['projekty.html', 'rysunki.html'];

function renderNoAI() {
  if (!NO_AI_PAGES.includes(location.pathname.split('/').pop())) return;
  const badge = document.createElement('div');
  badge.className = 'no-ai ring';
  badge.setAttribute('role', 'img');
  badge.dataset.i18nAttr = 'data-tip:noai;aria-label:noai';
  badge.innerHTML = ICONS.noAI;
  document.body.appendChild(badge);
}

// Pasek podstrony: <nav class="subnav" data-title="nav.projects"></nav>
function renderSubnav() {
  const nav = document.querySelector('.subnav');
  if (!nav) return;
  const current = location.pathname.split('/').pop();

  nav.innerHTML = `
    <a class="back-btn ring" href="index.html" data-sfx data-i18n-attr="aria-label:nav.back">${ICONS.back}</a>
    <h1 class="page-title" data-i18n="${nav.dataset.title}"></h1>
    <button class="burger" data-sfx aria-expanded="false" aria-controls="drawer" data-i18n-attr="aria-label:nav.menu">
      <span></span><span></span><span></span>
    </button>`;

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.id = 'drawer';
  drawer.innerHTML = `
    <button class="drawer-close" data-i18n-attr="aria-label:nav.close">&times;</button>
    <ul>
      ${PAGES.map((p) => `<li><a href="${p.href}" data-sfx data-i18n="${p.key}" ${p.href === current ? 'aria-current="page"' : ''}></a></li>`).join('')}
    </ul>`;
  const backdrop = document.createElement('div');
  backdrop.className = 'drawer-backdrop';
  document.body.append(backdrop, drawer);

  const burger = nav.querySelector('.burger');
  const toggle = (open) => {
    drawer.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => toggle(true));
  drawer.querySelector('.drawer-close').addEventListener('click', () => toggle(false));
  backdrop.addEventListener('click', () => toggle(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}

// Wejście z landingu: tytuł startuje tam, gdzie był kliknięty przycisk (zapis w sessionStorage
// z js/menu-transition.js), podjeżdża na swoje miejsce z lekkim przejechaniem i powrotem,
// a potem pojawia się reszta strony.
const FLY_KEY = 'menuFly';
const FLY_MS = 720;
const PUSHBACK_PX = 8; // o ile tytuł przejeżdża ponad swoje miejsce przed powrotem

function flyInTitle() {
  const root = document.documentElement;
  const done = () => root.classList.remove('fly-in');
  const title = document.querySelector('.subnav .page-title');

  let data = null;
  try {
    data = JSON.parse(sessionStorage.getItem(FLY_KEY));
    sessionStorage.removeItem(FLY_KEY);
  } catch { /* brak storage */ }

  const current = location.pathname.split('/').pop();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!title || !data || data.page !== current || Date.now() - data.t > 5000 || reduce) { done(); return; }

  const r = title.getBoundingClientRect();
  // tylko w pionie: przyciski na landingu stoją w tej samej osi X co tytuł (CSS --content-left)
  const from = `translate(0, ${data.top - r.top}px)`;
  const anim = title.animate(
    [
      // płynny start i rozpędzenie (ease-in-out), lekkie przejechanie ponad miejsce...
      { transform: from, width: `${data.width}px`, easing: 'cubic-bezier(.5, 0, .2, 1)' },
      { transform: `translate(0, ${-PUSHBACK_PX}px)`, width: `${r.width}px`, offset: 0.8, easing: 'cubic-bezier(.35, 0, .35, 1)' },
      // ...i miękki powrót na miejsce
      { transform: 'translate(0, 0)', width: `${r.width}px` },
    ],
    { duration: FLY_MS },
  );
  anim.finished.then(done, done);
}

// Dźwięk kliknięcia przy hoverze na wszystkim z atrybutem data-sfx
function bindSfx() {
  document.addEventListener('pointerover', (e) => {
    const target = e.target.closest('[data-sfx]');
    if (!target || target.contains(e.relatedTarget)) return;
    playClick();
  });
}

renderHeader();
renderSubnav();
renderNoAI();
applyLang(getLang());
flyInTitle();
initAudioUnlock();
bindSfx();
