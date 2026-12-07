# Portfolio - Bartłomiej Ziarno (3D Artist)

Kontekst dla Claude w VS Code. Czytaj przed każdą zmianą.

## Stack
- Czysty HTML + CSS + JS (ES modules). Bez frameworka i bez bundlera, dopóki właściciel nie poprosi.
- Three.js 0.187.0 z CDN przez `<script type="importmap">` w `index.html`, `projekty.html`, `o-mnie.html`, `kontakt.html`.
  Zmiana wersji = zmiana we wszystkich czterech.
- Deploy: repo `ziarnobartek-cloud/ziarnobartek-cloud.github.io` (GitHub Pages, domena w `CNAME`: www.bartek3d.dev). Push na `main` = publikacja. Nie usuwać `CNAME`.
- Uruchamianie: lokalny serwer (VS Code Live Server lub `npx serve .`). `file://` nie działa (moduły ES + ładowanie modeli).

## Struktura
```
index.html            landing: menu + scena 3D (postać + kot)
o-mnie.html           model 3D głowy (viewer, placeholder "head"), bio, narzędzia, CV
projekty.html         3 karty z podglądem 3D
rysunki.html          galeria masonry + lightbox
kontakt.html          dane kontaktowe + czerwony telefon 3D (js/three/phone-scene.js)
css/style.css         cały CSS, zmienne w :root
js/main.js            header, pasek podstron, menu boczne, język, dźwięk hover (wspólne)
js/i18n.js            słownik PL/EN (STRINGS) + applyLang/setLang
js/sfx.js             dźwięki (Web Audio; SFX_FILES = własne pliki)
js/rysunki.js         lista DRAWINGS -> galeria
js/menu-transition.js landing: klik w przycisk -> reszta znika, pozycja przycisku do sessionStorage ('menuFly'), przejście na podstronę.
                      Na podstronie tytuł (= zielony przycisk, .page-title) podjeżdża z tej pozycji z lekkim przejechaniem i powrotem
                      (main.js -> flyInTitle), potem pojawia się treść. Każda podstrona ma w <head> skrypt ustawiający html.fly-in.
js/three/landing-scene.js  konfiguracja ACTORS (modele na landingu), kamera, hover
js/three/viewer.js    podgląd 3D w kartach (data-viewer, data-model, data-placeholder, data-height)
js/three/actor.js     model albo placeholder, wspólny interfejs {update, setHover}
js/three/loaders.js   GLB/FBX/OBJ, osobne pliki animacji, normalizacja skali
js/three/phone-scene.js   kontakt: telefon spada, dzwoni co 4 s, hover/tap = podniesienie słuchawki (PHONE = konfiguracja)
js/three/lighting.js  wspólne światło: key/fill/rim + miękkie cienie (PCF) + ACES tone mapping
js/three/placeholders.js  prymitywy z animacją proceduralną (postać, kot, robot, environment, phone, head)
js/three/toon.js      litMat (MeshStandardMaterial, domyślny), toonMat (opcjonalny), obrys inverted hull, cień-blob
assets/models|img|sfx pliki
```

## Zasady
- Każdy widoczny tekst przez i18n: `data-i18n="klucz"` (tekst) lub `data-i18n-attr="aria-label:klucz;data-tip:klucz"`. Nowy klucz = wpis PL i EN w `js/i18n.js`.
- Teksty UI dosłowne i funkcjonalne. Bez sloganów, bez "marketingowych" podtytułów.
- Elementy z hover-dźwiękiem dostają atrybut `data-sfx`.
- Header i pasek podstron generuje `main.js`. Nowa podstrona: skopiuj `kontakt.html`, ustaw `data-title-key` na `<body>` i `data-title` na `<nav class="subnav">`, dodaj ją do `PAGES` w `main.js`.
- Kolory/fonty tylko przez zmienne CSS z `:root`.
- Fonty (Google Fonts): nazwisko w headerze, menu landingu i tytuły podstron = Climate Crisis (`--font-name`), ZAWSZE WIELKIMI LITERAMI (text-transform), cała reszta = DM Sans (`--font-display`, `--font-body`).
- Wszystko responsywne (breakpointy 900px i 560px). Hover nie istnieje na dotyku: każda interakcja hover musi mieć odpowiednik tap.
- Szanuj `prefers-reduced-motion`.
- Przyciski: nowoczesne, kolor `--green` = kolor pasków na bluzie Jurka, czarny tekst, zaokrąglone, miękki cień, BEZ grubych czarnych ramek.
- Tło: bardzo lekki ciepły gradient `--bg-gradient` (na `html`), sugeruje przestrzeń.
- Zawsze jasny motyw: `color-scheme: only light` w CSS + `<meta name="color-scheme" content="only light">` w każdym HTML (wyłącza auto-dark w przeglądarkach na telefonach).
- Landing: przyciski i Jurek wyśrodkowani w pionie (Jurek przez lens shift + zoom w `landing-scene.js`). Kot ukryty (`ACTORS.cat.hidden`). Linia pod headerem cienka (`--line`).
- Kółka po lewej (avatar, strzałka, znaczek AI) = klasa `.ring`: jeden rozmiar `--circle`, jedna grubość `--ring` (obwódka i kreski ikon), bez tła. Znaczek AI tylko na Projekty i Rysunki (`NO_AI_PAGES` w `main.js`).
- Menu landingu: duże słowa Climate Crisis, zielony pasek na hover; tytuł podstrony = to samo słowo z pełnym paskiem (`--title-size`, `--title-pad`).
- Światłocień w 3D realistyczny (MeshStandardMaterial + `lighting.js`), NIE komiksowy/toon.

## Modele 3D
- Format docelowy: **GLB**. FBX/OBJ działają, ale GLB jest mniejszy i szybszy.
- Podmiana na landingu: `ACTORS.character.url` / `ACTORS.cat.url` w `js/three/landing-scene.js`.
- Nazwy klipów: `clips.idle` i `clips.hover` to fragmenty nazw (case-insensitive). Nazwy klipów wypisują się w konsoli (`[actor] ... klipy ->`).
- Animacje w osobnych plikach (Mixamo / osobne take'i z Mayi): `animationFiles: { idle: '...fbx', wave: '...fbx' }`. Szkielet musi być ten sam co w modelu.
- `height` w konfiguracji = docelowa wysokość; skala z Mayi (cm) normalizuje się sama.
- Jeśli model się nie wczyta, aktor automatycznie wraca do placeholdera (ostrzeżenie w konsoli).
- Obrys `addOutline` z `toon.js` NIE działa na SkinnedMesh. Dla animowanych modeli użyj `OutlineEffect` z `three/addons/effects/OutlineEffect.js` (obsługuje skinning) albo obrysu w shaderze (przesunięcie wzdłuż normalnej).

## TODO (kolejność)
1. Postać (Jurek) podpięta: `assets/models/jurek_idle.fbx` (model + idle z Mixamo), `jurek_waving.fbx` (machanie w pętli przez cały hover, koniec od razu po zjechaniu myszką; kamera obrócona w prawo `VIEW.orbit`, postaci nie obracamy), tekstura `jurek_kolor.jpg` (ścieżki tekstur z FBX przepisuje `textures` w konfiguracji). Do zrobienia: kot; docelowo konwersja Jurka do GLB (mniejszy plik).
2. Podstrona projektu "Od szkicu do funkcjonalnego modelu 3D" (`projekt-postac.html`):
   - rysunki techniczne 2D postaci,
   - długi pasek PNG z procesem (szerokość strony),
   - miniatury kolejnych etapów (szkic, blockout, sculpt, retopo, UV, tekstury, rig),
   - interaktywny three.js jako nawigacja po umiejętnościach: background/environment design, storyboarding i kadrowanie, character design, modelowanie i retopologia, teksturowanie, rigging, animacja.
3. Podstrony "Environment design" i "Projekt robota" w tym samym szablonie. Linki w kartach `projekty.html` (teraz `href="#"`).
4. Sekcja wideo: docelowo 3-minutowa animacja (praca licencjacka); na razie kilka kilkusekundowych animacji pokazowych (`<video muted loop playsinline>` + poster).
5. Kontakt: e-mail i telefon wpisane; Instagram/LinkedIn do dodania później. CV w `o-mnie.html`, rysunki w `js/rysunki.js`.
6. Modele: głowa (`o-mnie.html` -> `data-model` na `.about-photo`), telefon (`PHONE.url` w `phone-scene.js`, klipy `ring` / `pickup`).
8. Optymalizacja: gltf-transform (Draco/Meshopt, KTX2), lazy loading modeli, preload hero modelu, meta OG, favicon.
9. Deploy (GitHub Pages / Netlify / Cloudflare Pages).
