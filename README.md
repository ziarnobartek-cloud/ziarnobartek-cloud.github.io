# Portfolio - Bartłomiej Ziarno

## Uruchomienie
Strona używa modułów ES i ładuje modele 3D, więc musi działać przez serwer (nie przez dwuklik w plik).

- VS Code: rozszerzenie **Live Server** -> prawy klik na `index.html` -> "Open with Live Server"
- albo w terminalu w tym folderze: `npx serve .` lub `python -m http.server 8000`

## Gdzie co podmienić
| Co | Gdzie |
|---|---|
| Modele postaci i kota | `js/three/landing-scene.js` -> `ACTORS` |
| Modele w kartach projektów | `projekty.html` -> atrybut `data-model` |
| Rysunki | pliki do `assets/img/drawings/`, wpisy w `js/rysunki.js` -> `DRAWINGS` |
| Dane kontaktowe | `kontakt.html` |
| Teksty PL/EN | `js/i18n.js` |
| Dźwięki (własne pliki) | `js/sfx.js` -> `SFX_FILES` |
| Kolory, fonty | `css/style.css` -> `:root` |

## Eksport modeli z Mayi
- Najlepiej: Maya -> FBX -> Blender -> **GLB** (Apply Transforms przed eksportem).
- FBX bezpośrednio: Bake Animation, jednostki cm (skala normalizuje się sama), każda animacja jako osobny take z nazwą (`idle`, `wave`) albo osobny plik.
- OBJ nie ma szkieletu ani animacji: tylko modele statyczne.
- Maks. 4 wpływy kości na wierzchołek, IK/constrainty zbejkowane do FK.
