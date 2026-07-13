const header = document.querySelector('[data-header]');
const hero = document.querySelector('.hero-scroll');
const rain = document.querySelector('.ingredient-rain');
const potWater = document.querySelector('.pot-water');

const rainSpecs = [
  ['beef', -32, 0.00, .78, 150, .72, 0], ['water', -25, .02, .58, 18, .86, 0],
  ['tendon', -8, .04, .74, -125, .66, 0], ['beef', 12, .06, .82, 185, .92, 1],
  ['water', 31, .08, .62, -16, .72, 1], ['beef', 44, .10, .76, -165, .68, 2],
  ['tendon', 25, .13, .70, 118, .78, 1], ['water', -30, .15, .55, 12, .62, 4],
  ['beef', -21, .17, .80, -205, .84, 3], ['tendon', 2, .19, .72, 145, .62, 2],
  ['water', 18, .21, .60, -10, .82, 3], ['beef', 37, .23, .84, 210, .76, 4],
  ['beef', -35, .25, .73, -130, .62, 5], ['water', -10, .27, .52, 14, .70, 5],
  ['tendon', 9, .29, .76, -170, .82, 3], ['beef', 29, .31, .79, 175, .94, 6],
  ['water', 47, .33, .58, -12, .56, 6], ['tendon', -32, .35, .71, 125, .68, 4],
  ['beef', -14, .37, .83, -220, .74, 7], ['water', 4, .39, .54, 10, .78, 7],
  ['beef', 22, .41, .77, 155, .82, 0], ['tendon', 40, .43, .75, -115, .72, 5],
  ['water', -32, .45, .57, 15, .66, 3], ['beef', -27, .47, .81, -185, .88, 2],
  ['tendon', -2, .49, .69, 138, .64, 6], ['water', 15, .51, .55, -11, .74, 0],
  ['beef', 34, .53, .78, 195, .70, 4], ['tendon', 48, .55, .73, -142, .80, 7],
  ['water', -17, .57, .56, 9, .60, 4], ['beef', 5, .59, .75, -170, .78, 6]
];

const impactSpecs = rainSpecs
  .map((spec, index) => ({ spec, index }))
  .filter(({ spec }) => spec[0] !== 'water');

rain.innerHTML = rainSpecs.map(([type, x, delay, fall, spin, scale, sprite]) => {
  const spriteX = (sprite % 4) * 33.333;
  const spriteY = sprite > 3 ? 100 : 0;
  return `<i class="rain-item rain-item--${type}" style="--x:${x};--delay:${delay};--fall:${fall};--spin:${spin};--scale:${scale};--sprite-x:${spriteX}%;--sprite-y:${spriteY}%"></i>`;
}).join('');

potWater.innerHTML = impactSpecs.map(({ spec, index }) => {
  const [, x,,,, scale] = spec;
  const impactScale = Math.max(.72, scale);
  return `<i class="water-impact" data-impact-index="${index}" style="--impact-x:${x};--impact-scale:${impactScale}"></i><b class="water-splash" data-impact-index="${index}" style="--impact-x:${x};--impact-scale:${impactScale}"></b>`;
}).join('');

const chunks = [...document.querySelectorAll('.rain-item')];
const steam = document.querySelector('.steam');
const ripples = [...document.querySelectorAll('.water-impact')];
const splashes = [...document.querySelectorAll('.water-splash')];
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
  const localProgress = [];

  chunks.forEach((chunk, index) => {
    const fall = Number(chunk.style.getPropertyValue('--fall')) || 1;
    const spin = Number(chunk.style.getPropertyValue('--spin')) || 180;
    const delay = Number(chunk.style.getPropertyValue('--delay')) || 0;
    const baseScale = Number(chunk.style.getPropertyValue('--scale')) || 1;
    const isIngredient = !chunk.classList.contains('rain-item--water');
    const dropDuration = Math.min(isIngredient ? .40 : .34, fall);
    const local = clamp((heroProgress - delay) / dropDuration);
    localProgress[index] = local;
    const eased = 1 - Math.pow(1 - local, 3);
    const hitPoint = isIngredient ? .70 : .86;
    const sink = isIngredient ? clamp((local - hitPoint) / .24) : 0;
    const y = -38 + eased * 116 + sink * 8;
    const drift = Math.sin(local * Math.PI * 2 + index * 1.7) * (9 + index % 4 * 3);
    let opacity = 0;
    if (local > .01 && local < hitPoint) opacity = clamp((local - .01) / .09);
    if (local >= hitPoint) opacity = clamp((.99 - local) / (isIngredient ? .25 : .16));
    const depthScale = isIngredient ? (.74 + eased * .42 - sink * .20) : (.86 + eased * .18);
    const rotate = spin * local + (isIngredient ? Math.sin(local * 7 + index) * 7 : 0);
    chunk.style.opacity = String(opacity);
    chunk.style.transform = `translate(calc(-50% + ${drift}px), ${y}vh) rotateX(${-sink * 18}deg) rotate(${rotate}deg) scale(${Math.max(.05, baseScale * depthScale)})`;
    if (isIngredient) {
      chunk.style.filter = `drop-shadow(0 ${15 - sink * 7}px ${14 - sink * 5}px rgba(30,0,0,${Math.max(.12, .30 - sink * .16)})) blur(${sink * .9}px)`;
    }
  });

  const impactProgress = clamp((heroProgress - .38) / .3);
  let waterEnergy = 0;
  impactSpecs.forEach(({ index: chunkIndex }, index) => {
    const local = localProgress[chunkIndex] || 0;
    const ring = clamp((local - .70) / .24);
    const splash = clamp((local - .68) / .13);
    const ringActive = local > .70 && local < .97;
    const splashActive = local > .68 && local < .83;
    if (ripples[index]) {
      ripples[index].style.opacity = String(ringActive ? (1 - ring) * .62 : 0);
      ripples[index].style.transform = `translate(-50%, -50%) scale(${.18 + ring * 2.8})`;
    }
    if (splashes[index]) {
      splashes[index].style.opacity = String(splashActive ? (1 - splash) * .78 : 0);
      splashes[index].style.transform = `translate(-50%, calc(-50% - ${splash * 28}px)) scale(${.28 + splash * 1.8})`;
    }
    if (ringActive) {
      waterEnergy = Math.max(waterEnergy, clamp(1 - Math.abs(local - .76) / .26));
    }
  });
  const finalWaterEnergy = Math.max(impactProgress * .3, waterEnergy);
  potWater.style.setProperty('--water-energy', String(finalWaterEnergy));
  potWater.style.setProperty('--water-glow', `${20 + finalWaterEnergy * 34}px`);
  potWater.style.setProperty('--water-sheen', String(.28 + finalWaterEnergy * .34));
  steam.style.opacity = String(clamp((heroProgress - .52) / .22));
  progressBar.style.width = `${heroProgress * 100}%`;

  const t = key => window.kokoI18n?.getText(key) || key;
  const steps = [
    ['01', t('step1')],
    ['02', t('step2')],
    ['03', t('step3')],
    ['04', t('step4')]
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
    const code = button.dataset.languageCode || 'zh-CN';
    window.kokoI18n?.applyLanguage(code);
    closeMenus();
  });
});

window.addEventListener('koko:language', event => {
  if (event.detail?.code) {
    applicationSubmitLabel = applicationSubmit?.innerHTML;
    requestHeroRender();
  }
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
  menuToggle.setAttribute('aria-label', open ? (window.kokoI18n?.getText('menuClose') || '关闭菜单') : (window.kokoI18n?.getText('menuOpen') || '打开菜单'));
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
  showToast(window.kokoI18n?.getText('contactSaved') || '合作意向已保存在本机。正式上线时接入品牌方接口即可发送。');
});

const applicationDialog = document.querySelector('[data-application-dialog]');
const applicationForm = document.querySelector('[data-application-form]');
const applicationPosition = document.querySelector('[data-application-position]');
const applicationSubmit = applicationForm?.querySelector('button[type="submit"]');
let applicationSubmitLabel = applicationSubmit?.innerHTML;

document.querySelectorAll('[data-open-application]').forEach(button => {
  button.addEventListener('click', () => {
    const job = button.dataset.job;
    if (job && applicationPosition) applicationPosition.value = job;
    applicationDialog.showModal();
  });
});

document.querySelector('[data-close-application]')?.addEventListener('click', () => applicationDialog.close());
applicationDialog?.addEventListener('click', event => {
  if (event.target === applicationDialog) applicationDialog.close();
});

applicationForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const resume = formData.get('resume');
  const snapshot = Object.fromEntries([...formData.entries()].filter(([, value]) => typeof value === 'string'));

  if (resume && resume.size > 4 * 1024 * 1024) {
    showToast(window.kokoI18n?.getText('resumeSizeError') || '简历附件建议控制在 4MB 内，请压缩后再投递。');
    return;
  }

  if (applicationSubmit) {
    applicationSubmit.disabled = true;
    applicationSubmit.innerHTML = window.kokoI18n?.getText('submitting') || '正在投递，请稍候…';
  }

  try {
    if (window.location.protocol === 'file:') {
      localStorage.setItem('koko-bowl-career-application-draft', JSON.stringify({ ...snapshot, savedAt: new Date().toISOString() }));
      showToast(window.kokoI18n?.getText('localDraft') || '本地预览已保存投递信息；上线后会通过接口发送至招聘邮箱。');
      applicationDialog.close();
      form.reset();
      return;
    }

    const response = await fetch('/api/apply', {
      method: 'POST',
      body: formData
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || window.kokoI18n?.getText('submitError') || '投递暂未成功，请稍后再试。');

    showToast(result.message || window.kokoI18n?.getText('resumeSent') || '简历已投递，我们会尽快查看。');
    applicationDialog.close();
    form.reset();
  } catch (error) {
    localStorage.setItem('koko-bowl-career-application-draft', JSON.stringify({ ...snapshot, savedAt: new Date().toISOString() }));
    showToast(error.message || window.kokoI18n?.getText('savedError') || '投递暂未成功，已先为您保存在本机。');
  } finally {
    if (applicationSubmit) {
      applicationSubmit.disabled = false;
      applicationSubmit.innerHTML = applicationSubmitLabel;
    }
  }
});
