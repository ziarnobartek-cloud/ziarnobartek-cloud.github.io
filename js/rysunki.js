// Galeria rysunków. Dodanie rysunku = plik w assets/img/drawings/ + jedna linia poniżej.
// size: '' | 'tall' | 'wide' | 'big'
import { t } from './i18n.js';

const DRAWINGS = [
  { src: null, size: '', title: '' },
  { src: null, size: 'big', title: '' },
  { src: null, size: 'wide', title: '' },
  { src: null, size: 'wide', title: '' },
  { src: null, size: 'tall', title: '' },
  { src: null, size: '', title: '' },
  { src: null, size: 'big', title: '' },
  { src: null, size: '', title: '' },
  { src: null, size: 'tall', title: '' },
  // { src: 'assets/img/drawings/01.jpg', size: 'tall', title: 'Szkic postaci' },
];

const gallery = document.querySelector('[data-gallery]');
const lightbox = document.querySelector('[data-lightbox]');
const lbImg = lightbox.querySelector('img');
const lbCap = lightbox.querySelector('figcaption');

function render() {
  gallery.innerHTML = '';
  DRAWINGS.forEach((d, i) => {
    const fig = document.createElement('figure');
    fig.className = `tile ${d.size}`.trim();
    if (d.src) {
      const img = document.createElement('img');
      img.src = d.src;
      img.alt = d.title || '';
      img.loading = 'lazy';
      fig.appendChild(img);
      fig.tabIndex = 0;
      const open = () => {
        lbImg.src = d.src;
        lbImg.alt = d.title || '';
        lbCap.textContent = d.title || '';
        lightbox.showModal();
      };
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    } else {
      fig.classList.add('placeholder');
      fig.textContent = `${t('drawings.empty')} ${i + 1}`;
    }
    gallery.appendChild(fig);
  });
}

lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox || e.target.closest('.lightbox-close')) lightbox.close();
});

window.addEventListener('langchange', render);
render();
