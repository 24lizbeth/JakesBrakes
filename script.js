/* =====================================================================
   BYRNE HEATING & AIR | CENTRAL SITE CONFIGURATION
   Replace the placeholders before publishing. Never put a CAPTCHA secret
   key in this file. Set the secret key in the Formspree dashboard only.
   ===================================================================== */
const SITE_CONFIG = {
    formEndpoint: 'https://formspree.io/f/YOUR_FORM_ID',
    recaptchaSiteKey: 'YOUR_RECAPTCHA_SITE_KEY',
    googleReviewsUrl: '',
    facebookUrl: '',
    instagramUrl: ''
};

/* NAVIGATION */
const header = document.querySelector('.site-header');
const mobileToggle = document.querySelector('.mobile-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const desktopDropdown = document.querySelector('.nav-dropdown');
const desktopToggle = document.querySelector('.dropdown-toggle');

function updateHeader() {
    header.classList.toggle('scrolled', window.scrollY > 20);
}

function closeMobileMenu() {
    mobileMenu.hidden = true;
    mobileToggle.setAttribute('aria-expanded', 'false');
    header.classList.remove('menu-open');
}

updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
mobileToggle.addEventListener('click', () => {
    const open = mobileMenu.hidden;
    mobileMenu.hidden = !open;
    mobileToggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('menu-open', open);
});
mobileMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMobileMenu);
});
desktopToggle.addEventListener('click', () => {
    const open = desktopDropdown.classList.toggle('open');
    desktopToggle.setAttribute('aria-expanded', String(open));
});
desktopDropdown.addEventListener('mouseenter', () => {
    desktopToggle.setAttribute('aria-expanded', 'true');
});
desktopDropdown.addEventListener('mouseleave', () => {
    desktopDropdown.classList.remove('open');
    desktopToggle.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        const mobileWasOpen = !mobileMenu.hidden;
        closeMobileMenu();
        if (mobileWasOpen) mobileToggle.focus();
        desktopDropdown.classList.remove('open');
        desktopToggle.setAttribute('aria-expanded', 'false');
    }
});
window.matchMedia('(min-width: 781px)').addEventListener('change', event => {
    if (event.matches) closeMobileMenu();
});

/* REVIEW AND SOCIAL LINKS | No fabricated review ratings or accounts. */
const externalLinks = {
    reviews: SITE_CONFIG.googleReviewsUrl,
    facebook: SITE_CONFIG.facebookUrl,
    instagram: SITE_CONFIG.instagramUrl
};
document.querySelectorAll('[data-external]').forEach(link => {
    const url = externalLinks[link.dataset.external];
    if (url) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
    } else {
        link.addEventListener('click', event => {
            event.preventDefault();
            const original = link.getAttribute('aria-label') || link.textContent.trim();
            window.alert(`${original} — link not configured yet.`);
        });
    }
});

/* FORM SETUP | Shared configuration, native HTML inputs on every page. */
const forms = document.querySelectorAll('.service-form');
const endpointReady = /^https:\/\/formspree\.io\/f\/[A-Za-z0-9]+$/.test(SITE_CONFIG.formEndpoint);
const captchaReady = SITE_CONFIG.recaptchaSiteKey !== 'YOUR_RECAPTCHA_SITE_KEY' && Boolean(SITE_CONFIG.recaptchaSiteKey);

window.renderByrneCaptchas = function () {
    forms.forEach(form => {
        const widget = form.querySelector('.captcha-widget');
        const placeholder = form.querySelector('.captcha-placeholder');
        widget.dataset.widgetId = window.grecaptcha.render(widget, {
            sitekey: SITE_CONFIG.recaptchaSiteKey
        });
        placeholder.hidden = true;
    });
};

if (captchaReady) {
    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?onload=renderByrneCaptchas&render=explicit';
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
}

forms.forEach(form => {
    form.action = SITE_CONFIG.formEndpoint;
    const status = form.querySelector('.form-status');
    const submitButton = form.querySelector('button[type="submit"]');
    const checkboxes = [...form.querySelectorAll('input[type="checkbox"]')];

    function validateServices() {
        const selected = checkboxes.some(checkbox => checkbox.checked);
        checkboxes[0].setCustomValidity(selected ? '' : 'Please select at least one service.');
        return selected;
    }
    checkboxes.forEach(checkbox => checkbox.addEventListener('change', validateServices));

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!validateServices()) {
            form.reportValidity();
            return;
        }
        if (!endpointReady || !captchaReady) {
            status.textContent = 'Online requests are not configured yet. Please call (972) 800-9993 to request your free estimate.';
            return;
        }
        const widgetId = form.querySelector('.captcha-widget').dataset.widgetId;
        if (!window.grecaptcha || widgetId === undefined || !window.grecaptcha.getResponse(Number(widgetId))) {
            status.textContent = 'Please complete the reCAPTCHA security check.';
            return;
        }
        submitButton.disabled = true;
        status.textContent = 'Sending your request…';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });
            if (!response.ok) throw new Error('Submission failed');
            form.reset();
            checkboxes[0].setCustomValidity('');
            status.textContent = 'Thank you! Your service request has been sent.';
        } catch (error) {
            status.textContent = 'Your request could not be sent. Please try again or call (972) 800-9993.';
        } finally {
            window.grecaptcha.reset(Number(widgetId));
            submitButton.disabled = false;
        }
    });
});

/* Auto-update the copyright year. */
document.querySelectorAll('[data-year]').forEach(element => {
    element.textContent = new Date().getFullYear();
});



const API = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const year = document.getElementById('year');
const make = document.getElementById('make');
const model = document.getElementById('model');
const manual = document.getElementById('manual');
const manualMake = document.getElementById('manual-make');
const manualModel = document.getElementById('manual-model');
const status = document.getElementById('vehicle-status');
let requestId = 0;
let makesCache;
const modelCache = new Map();

for (let y = new Date().getFullYear() + 1; y >= 1900; y--) {
  year.add(new Option(y, y));
}

function reset(select, placeholder) {
  select.replaceChildren(new Option(placeholder, ''));
  select.disabled = true;
}

async function getData(endpoint) {
  const response = await fetch(`${API}/${endpoint}?format=json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.Results)) throw new Error('Invalid response');
  return data.Results;
}

async function loadMakes() {
  const id = ++requestId;
  reset(make, 'Select Make');
  reset(model, 'Select Model');
  status.textContent = '';
  if (!year.value || manual.checked) return;
  reset(make, 'Loading makes...');
  try {
    makesCache ??= (await getData('GetAllMakes'))
      .filter(m => m.Make_Name && m.Make_ID)
      .sort((a, b) => a.Make_Name.localeCompare(b.Make_Name));
    if (id !== requestId) return;
    reset(make, 'Select Make');
    for (const m of makesCache) {
      const option = new Option(m.Make_Name, m.Make_Name);
      option.dataset.id = m.Make_ID;
      make.add(option);
    }
    make.disabled = false;
  } catch (error) {
    if (id !== requestId) return;
    reset(make, 'Unable to load makes');
    status.textContent = 'Could not load makes. Try another year or enter your vehicle manually.';
  }
}

async function loadModels() {
  const id = ++requestId;
  reset(model, 'Select Model');
  status.textContent = '';
  if (!year.value || !make.value || manual.checked) return;
  const makeId = make.selectedOptions[0].dataset.id;
  const key = `${year.value}/${makeId}`;
  reset(model, 'Loading models...');
  try {
    if (!modelCache.has(key)) {
      const results = await getData(`GetModelsForMakeIdYear/makeId/${makeId}/modelyear/${year.value}`);
      const names = [...new Set(results.map(m => m.Model_Name).filter(Boolean))];
      modelCache.set(key, names.sort((a, b) => a.localeCompare(b)));
    }
    if (id !== requestId) return;
    const models = modelCache.get(key);
    reset(model, models.length ? 'Select Model' : 'No models found');
    for (const name of models) model.add(new Option(name, name));
    model.disabled = models.length === 0;
    if (!models.length) status.textContent = 'No models found for this year and make. Enter your vehicle manually.';
  } catch (error) {
    if (id !== requestId) return;
    reset(model, 'Unable to load models');
    status.textContent = 'Could not load models. Try selecting the make again or enter your vehicle manually.';
  }
}

function setManualMode() {
  const active = manual.checked;
  make.hidden = model.hidden = active;
  manualMake.hidden = manualModel.hidden = !active;
  manualMake.disabled = manualModel.disabled = !active;
  document.getElementById('make-label').htmlFor = active ? 'manual-make' : 'make';
  document.getElementById('model-label').htmlFor = active ? 'manual-model' : 'model';
  loadMakes();
  if (year.value && Number(year.value) < 1996) {
    status.textContent = 'Model years before 1996 require manual make and model entry.';
  }
}

year.addEventListener('change', () => {
  const older = Boolean(year.value) && Number(year.value) < 1996;
  manual.checked = older;
  manual.disabled = older;
  setManualMode();
});
make.addEventListener('change', loadModels);
manual.addEventListener('change', setManualMode);

// When embedding in a larger form, prevent submission while lookup is incomplete.
document.getElementById('vehicle-form').addEventListener('submit', event => {
  if (!manual.checked && (!make.value || !model.value || make.disabled || model.disabled)) {
    event.preventDefault();
    status.textContent = 'Select a year, make and model, or enter your vehicle manually.';
  }
});
