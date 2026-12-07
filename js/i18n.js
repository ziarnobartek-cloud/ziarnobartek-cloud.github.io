// Słownik tłumaczeń. Klucz -> { pl, en }.
// Użycie w HTML:
//   <span data-i18n="nav.about"></span>                  -> textContent
//   <a data-i18n-attr="aria-label:nav.about;title:x">    -> atrybuty
export const STRINGS = {
  'title.home':      { pl: 'Bartłomiej Ziarno - Artysta 3D', en: 'Bartłomiej Ziarno - 3D Artist' },
  'title.about':     { pl: 'O mnie - Bartłomiej Ziarno', en: 'About - Bartłomiej Ziarno' },
  'title.projects':  { pl: 'Projekty - Bartłomiej Ziarno', en: 'Projects - Bartłomiej Ziarno' },
  'title.drawings':  { pl: 'Rysunki - Bartłomiej Ziarno', en: 'Drawings - Bartłomiej Ziarno' },
  'title.contact':   { pl: 'Kontakt - Bartłomiej Ziarno', en: 'Contact - Bartłomiej Ziarno' },

  'role':            { pl: 'Artysta 3D', en: '3D Artist' },

  'nav.about':       { pl: 'O mnie', en: 'About me' },
  'nav.projects':    { pl: 'Projekty', en: 'Projects' },
  'nav.drawings':    { pl: 'Rysunki', en: 'Drawings' },
  'nav.contact':     { pl: 'Kontakt', en: 'Contact' },
  'nav.back':        { pl: 'Wróć', en: 'Back' },
  'nav.menu':        { pl: 'Menu', en: 'Menu' },
  'nav.close':       { pl: 'Zamknij', en: 'Close' },

  'lang.pl.tip':     { pl: 'Polski', en: 'Polski' },
  'lang.en.tip':     { pl: 'I speak fluent English', en: 'I speak fluent English' },

  'noai':            { pl: 'Prace wykonane bez generatywnego AI', en: 'Artwork made without generative AI' },

  'projects.p1':     { pl: 'Od szkicu do funkcjonalnego modelu 3D', en: 'From sketch to a functional 3D model' },
  'projects.p2':     { pl: 'Environment design', en: 'Environment design' },
  'projects.p3':     { pl: 'Projekt robota', en: 'Robot design' },

  'contact.email':   { pl: 'e-mail', en: 'e-mail' },
  'contact.phone':   { pl: 'tel.', en: 'phone' },
  'contact.ig':      { pl: 'ig', en: 'ig' },
  'contact.li':      { pl: 'LinkedIn', en: 'LinkedIn' },

  'about.head':      { pl: 'Model 3D mojej głowy', en: '3D model of my head' },
  'about.bio':       {
    pl: 'TODO: krótki opis - kim jesteś, czym się zajmujesz, czego szukasz (praca, praktyki, zlecenia).',
    en: 'TODO: short bio - who you are, what you do, what you are looking for (job, internship, freelance).',
  },
  'about.tools':     { pl: 'Narzędzia', en: 'Tools' },
  'about.cv':        { pl: 'Pobierz CV', en: 'Download CV' },

  'drawings.empty':  { pl: 'miejsce na rysunek', en: 'drawing slot' },
};

const STORAGE_KEY = 'lang';
const SUPPORTED = ['pl', 'en'];

export function getLang() {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
  if (SUPPORTED.includes(saved)) return saved;
  return (navigator.language || 'pl').toLowerCase().startsWith('pl') ? 'pl' : 'en';
}

export function t(key, lang = getLang()) {
  const entry = STRINGS[key];
  if (!entry) { console.warn(`[i18n] brak klucza: ${key}`); return key; }
  return entry[lang] ?? entry.pl;
}

export function applyLang(lang, root = document) {
  document.documentElement.lang = lang;

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n, lang);
  });

  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key, lang));
    });
  });

  const titleKey = document.body.dataset.titleKey;
  if (titleKey) document.title = t(titleKey, lang);

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });
}

export function setLang(lang) {
  if (!SUPPORTED.includes(lang)) return;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
  applyLang(lang);
  window.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
}
