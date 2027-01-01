import './styles.css';
import { descriptions, i18n, titles, type Lang } from './i18n';

function setLang(lang: Lang) {
  const dict = i18n[lang];
  if (!dict) return;

  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = titles[lang];
  const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descMeta) descMeta.content = descriptions[lang];

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key] !== undefined) {
      if (el.hasAttribute('data-i18n-html')) {
        el.innerHTML = dict[key];
      } else {
        el.textContent = dict[key];
      }
    }
  });

  document.querySelectorAll<HTMLButtonElement>('.lang-switch button').forEach((btn) => {
    const isActive = btn.getAttribute('data-lang') === lang;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', String(isActive));
  });

  const url = new URL(window.location.href);
  if (lang === 'zh') {
    url.searchParams.delete('lang');
  } else {
    url.searchParams.set('lang', lang);
  }
  history.replaceState(null, '', url);
}

function getInitialLang(): Lang {
  const params = new URLSearchParams(window.location.search);
  return params.get('lang') === 'en' ? 'en' : 'zh';
}

const initialLang = getInitialLang();
if (initialLang !== 'zh') {
  setLang(initialLang);
}

document.querySelectorAll<HTMLButtonElement>('.lang-switch button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-lang');
    if (target === 'zh' || target === 'en') {
      setLang(target);
    }
  });
});

const nav = document.querySelector<HTMLElement>('.nav');
if (nav) {
  window.addEventListener(
    'scroll',
    () => {
      nav.classList.toggle('scrolled', window.scrollY > 20);
    },
    { passive: true }
  );
}
