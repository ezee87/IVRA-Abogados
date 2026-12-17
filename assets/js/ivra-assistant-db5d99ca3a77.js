import config from '/assets/js/ivra-config-91cd04e28d03.js';
import { areas, plazos, preferencias, mensaje } from '/assets/js/ivra-consultas-data-22212ef6ae34.mjs';
import '/assets/js/ivra-whatsapp-ef1e4ab2d400.js';

for (const link of document.querySelectorAll('[data-ivra-email]')) {
  link.href = 'mailto:' + config.correo;
}

const dialog = document.createElement('dialog');
dialog.className = 'ivra-assistant';
dialog.setAttribute('aria-labelledby', 'ivra-assistant-title');
dialog.innerHTML = `
  <header class="ivra-assistant__header">
    <h2 id="ivra-assistant-title" tabindex="-1" autofocus>Cuéntenos su caso</h2>
    <button type="button" class="ivra-close" aria-label="Cerrar consulta">
      <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
        <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
    </button>
    <div class="ivra-progress">
      <span id="ivra-progress" role="status"></span>
      <div class="ivra-progress__track" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    </div>
  </header>
  <form novalidate>
    <div id="ivra-step"></div>
    <p class="ivra-error" id="ivra-error" aria-live="polite"></p>
    <div class="ivra-actions">
      <button class="button ivra-secondary" type="button" id="ivra-back">Atrás</button>
      <button class="button" type="submit" id="ivra-next">Siguiente</button>
    </div>
  </form>`;
document.body.append(dialog);

const form = dialog.querySelector('form');
const panel = dialog.querySelector('#ivra-step');
const progress = dialog.querySelector('#ivra-progress');
const close = dialog.querySelector('.ivra-close');
const back = dialog.querySelector('#ivra-back');
const next = dialog.querySelector('#ivra-next');
const error = dialog.querySelector('.ivra-error');
const keys = ['area', 'tipo', 'plazo', 'preferencia'];
const titles = ['Área', 'Tipo de asunto', 'Plazo', 'Preferencia de contacto'];
let step = 0;
let opener = null;
let answers = {};
let resizeAnimation;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function choices() {
  return [
    Object.values(areas).map(area => area[0]),
    [...(Object.values(areas).find(area => area[0] === answers.area)?.slice(1) || []), 'Otro asunto del área'],
    plazos,
    preferencias,
  ][step];
}

function renderQuestion() {
  const field = document.createElement('fieldset');
  field.setAttribute('aria-describedby', error.id);
  const legend = document.createElement('legend');
  legend.textContent = titles[step];
  const options = document.createElement('div');
  options.className = 'ivra-options';
  field.append(legend, options);
  for (const value of choices()) {
    const label = document.createElement('label');
    label.className = 'ivra-option';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = keys[step];
    input.value = value;
    input.required = true;
    input.checked = answers[keys[step]] === value;
    label.append(input, document.createTextNode(value));
    options.append(label);
  }
  panel.append(field);
  return legend;
}

function renderSummary() {
  const heading = document.createElement('h3');
  heading.textContent = 'Revise su consulta';
  const details = document.createElement('dl');
  keys.forEach((key, index) => {
    const label = document.createElement('dt');
    const answer = document.createElement('dd');
    label.textContent = titles[index];
    answer.textContent = answers[key];
    details.append(label, answer);
  });
  const notice = document.createElement('p');
  notice.className = 'ivra-privacy';
  notice.textContent = 'Por privacidad, no incluya documentos personales ni información sensible de su caso en este primer mensaje.';
  const privacy = document.createElement('a');
  privacy.href = '/aviso-de-privacidad/';
  privacy.textContent = 'Aviso de privacidad';
  notice.append(' ', privacy);
  panel.append(heading, details, notice);

  const body = encodeURIComponent(mensaje(answers));
  const links = [
    ['Abrir WhatsApp', 'https://wa.me/' + config.whatsapp + '?text=' + body, true],
    ['Enviar por correo', 'mailto:' + config.correo + '?subject=' + encodeURIComponent('Consulta: ' + answers.area) + '&body=' + body, false],
  ];
  for (const [label, url, isWhatsApp] of links) {
    const link = document.createElement('a');
    link.href = url;
    link.textContent = label;
    link.className = 'button ivra-send' + (isWhatsApp ? '' : ' ivra-secondary');
    if (isWhatsApp) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    link.addEventListener('click', () => {
      fetch(config.endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...answers, origen: location.pathname}),
        keepalive: true,
      }).catch(() => {});
    });
    next.before(link);
  }
  return heading;
}

function render() {
  const previousHeight = dialog.open ? dialog.getBoundingClientRect().height : 0;
  resizeAnimation?.cancel();
  const summary = step === keys.length;
  error.textContent = '';
  panel.replaceChildren();
  back.hidden = step === 0;
  back.textContent = summary ? 'Editar respuestas' : 'Atrás';
  next.hidden = summary;
  progress.textContent = summary ? 'Paso 4 de 4 · Resumen' : `Paso ${step + 1} de 4`;
  dialog.classList.toggle('ivra-assistant--summary', summary);
  dialog.dataset.step = String(Math.min(step + 1, keys.length));

  form.querySelectorAll('.ivra-send').forEach(link => link.remove());
  const heading = summary ? renderSummary() : renderQuestion();
  if (dialog.open) {
    const height = dialog.getBoundingClientRect().height;
    if (!reducedMotion.matches && Math.abs(previousHeight - height) > 1) {
      resizeAnimation = dialog.animate(
        [{height: `${previousHeight}px`}, {height: `${height}px`}],
        {duration: 220, easing: 'cubic-bezier(.2,.7,.25,1)'},
      );
    }
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
    dialog.scrollTop = 0;
  }
}

function open(trigger, slug) {
  opener = trigger;
  answers = {};
  step = 0;
  if (Object.hasOwn(areas, slug)) {
    answers.area = areas[slug][0];
    step = 1;
  }
  render();
  dialog.showModal();
}

for (const trigger of document.querySelectorAll('[data-ivra-open]')) {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    open(trigger);
  });
}
close.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  resizeAnimation?.cancel();
  opener?.focus({preventScroll: true});
});

// Keep Tab within the modal while leaving radio groups to native keyboard navigation.
dialog.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const actions = [...form.querySelectorAll('.ivra-actions :is(a,button)')].filter(control => !control.hidden);
  const last = actions.at(-1);
  if (event.shiftKey && document.activeElement === close) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    close.focus();
  }
});

form.addEventListener('change', () => { error.textContent = ''; });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (step >= keys.length) return;
  const selected = panel.querySelector('input:checked');
  if (!selected) {
    error.textContent = 'Seleccione una opción para continuar.';
    return;
  }
  if (step === 0 && answers.area !== selected.value) delete answers.tipo;
  answers[keys[step]] = selected.value;
  step += 1;
  render();
});
back.addEventListener('click', () => {
  const selected = panel.querySelector('input:checked');
  if (selected) answers[keys[step]] = selected.value;
  step -= 1;
  render();
});

const slug = new URLSearchParams(location.search).get('area');
if (location.pathname === '/contacto/' && Object.hasOwn(areas, slug)) {
  open(document.querySelector('.ivra-contact [data-ivra-open]'), slug);
}
