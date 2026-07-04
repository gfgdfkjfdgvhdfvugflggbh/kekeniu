const header = document.querySelector('[data-header]');
const hero = document.querySelector('.hero-scroll');
const chunks = [...document.querySelectorAll('.beef-chunk')];
const steam = document.querySelector('.steam');
const broth = document.querySelector('.broth');
const ripples = [...document.querySelectorAll('.broth-ripple')];
const progressBar = document.querySelector('[data-progress-bar]');
const progressNumber = document.querySelector('[data-progress-number]');
const progressLabel = document.querySelector('[data-progress-label]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let heroProgress = 0;
let ticking = false;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function renderHero() {
  ticking = false;
  const rect = hero.getBoundingClientRect();
  const distance = hero.offsetHeight - window.innerHeight;
  heroProgress = clamp(-rect.top / distance);

  chunks.forEach((chunk, index) => {
    const fall = Number(chunk.style.getPropertyValue('--fall')) || 1;
    const spin = Number(chunk.style.getPropertyValue('--spin')) || 180;
    const delay = index * 0.035;
    const local = clamp((heroProgress - delay) / Math.max(.4, fall));
    const eased = 1 - Math.pow(1 - local, 3);
    const y = -18 + eased * 64;
    const drift = Math.sin(local * Math.PI * 2 + index) * 16;
    let opacity = 0;
    if (local > .02 && local < .8) opacity = clamp((local - .02) / .12);
    if (local >= .8) opacity = clamp((.94 - local) / .14);
    chunk.style.opacity = String(opacity);
    chunk.style.transform = `translate(calc(-50% + ${drift}px), ${y}vh) rotate(${spin * local}deg) scale(var(--scale))`;
  });

  const impactProgress = clamp((heroProgress - .38) / .3);
  broth.style.setProperty('--broth-energy', String(impactProgress));
  ripples.forEach((ripple, index) => {
    const pulse = clamp((impactProgress - index * .12) / .5);
    ripple.style.opacity = String((1 - pulse) * .55);
    ripple.style.transform = `translate(-50%, -50%) scale(${.3 + pulse * 2.6})`;
  });
  steam.style.opacity = String(clamp((heroProgress - .52) / .22));
  progressBar.style.width = `${heroProgress * 100}%`;

  const steps = [
    ['01', '鲜肉现切'],
    ['02', '鲜肉入卤'],
    ['03', '火候入味'],
    ['04', '一锅正好']
  ];
  const step = Math.min(3, Math.floor(heroProgress * 4));
  progressNumber.textContent = steps[step][0];
  progressLabel.textContent = steps[step][1];
  header.classList.toggle('scrolled', rect.bottom < window.innerHeight * .28);
}

function requestHeroRender() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(renderHero);
  }
}

if (!reducedMotion) {
  window.addEventListener('scroll', requestHeroRender, { passive: true });
  window.addEventListener('resize', requestHeroRender);
  renderHero();
} else {
  chunks.forEach(chunk => { chunk.style.opacity = '0'; });
  steam.style.opacity = '.75';
  header.classList.toggle('scrolled', window.scrollY > 100);
}

const navItems = [...document.querySelectorAll('.nav-item')];
const languageMenu = document.querySelector('.language-menu');

function closeMenus(except) {
  navItems.forEach(item => {
    if (item !== except) {
      item.classList.remove('open');
      item.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false');
    }
  });
  if (except !== languageMenu) {
    languageMenu.classList.remove('open');
    languageMenu.querySelector('.language-trigger').setAttribute('aria-expanded', 'false');
  }
}

navItems.forEach(item => {
  const trigger = item.querySelector('.nav-trigger');
  trigger.addEventListener('click', event => {
    event.stopPropagation();
    const opening = !item.classList.contains('open');
    closeMenus(item);
    item.classList.toggle('open', opening);
    trigger.setAttribute('aria-expanded', String(opening));
  });
  item.addEventListener('mouseenter', () => {
    if (window.matchMedia('(hover:hover)').matches) {
      closeMenus(item);
      item.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
  item.addEventListener('mouseleave', () => {
    if (window.matchMedia('(hover:hover)').matches) {
      item.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    }
  });
});

const languageTrigger = languageMenu.querySelector('.language-trigger');
languageTrigger.addEventListener('click', event => {
  event.stopPropagation();
  const opening = !languageMenu.classList.contains('open');
  closeMenus(languageMenu);
  languageMenu.classList.toggle('open', opening);
  languageTrigger.setAttribute('aria-expanded', String(opening));
});

const toast = document.querySelector('[data-toast]');
let toastTimer;
function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

document.querySelectorAll('[data-language]').forEach(button => {
  button.addEventListener('click', () => {
    const language = button.dataset.language;
    if (language !== '简体中文') {
      showToast(`${language}版本正在准备，当前继续展示简体中文。`);
    }
    closeMenus();
  });
});

document.addEventListener('click', () => closeMenus());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenus();
});

const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
function setMobileMenu(open) {
  document.body.classList.toggle('menu-open', open);
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
}
menuToggle.addEventListener('click', () => setMobileMenu(!mobileMenu.classList.contains('open')));
mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMobileMenu(false)));

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reducedMotion) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px' });
  reveals.forEach(element => revealObserver.observe(element));
} else {
  reveals.forEach(element => element.classList.add('visible'));
}

const dialog = document.querySelector('[data-contact-dialog]');
document.querySelector('[data-open-contact]').addEventListener('click', () => dialog.showModal());
document.querySelector('[data-close-contact]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

document.querySelector('[data-contact-form]').addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  localStorage.setItem('koko-bowl-partnership-interest', JSON.stringify({ ...data, savedAt: new Date().toISOString() }));
  dialog.close();
  event.currentTarget.reset();
  showToast('合作意向已保存在本机。正式上线时接入品牌方接口即可发送。');
});
