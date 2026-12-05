// Menus over the 3D scene: the home screen with its settings dialog, the
// character creator, and the switch between them and the game.
import { GENDERS, NAME_MAX, SWATCHES, loadCharacter, nameError, saveCharacter, saveSettings } from './character.js';
import { createCreatorPreview } from './creator-preview.js';
import { ICONS } from './icons.js';
import { createLogo } from './logo.js';

const SWATCH_GROUPS = [
  ['skin', 'Skin tone', 'skin'],
  ['hair', 'Hair colour', 'hair'],
  ['shirt', 'Shirt', 'shirt'],
  ['pants', 'Pants', 'pants'],
];
const QUALITIES = [['low', 'Low'], ['high', 'High']];

function el(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

function button(className, parent, text, onClick, testid) {
  const b = el('button', className, parent, text);
  b.type = 'button';
  if (onClick) b.addEventListener('click', onClick);
  if (testid) b.dataset.testid = testid;
  return b;
}

/** `name` is a key of ICONS; the markup is static. */
function icon(name, parent) {
  const node = el('span', 'icon', parent);
  node.innerHTML = ICONS[name];
  return node;
}

/** A row of mutually exclusive buttons. Returns a function that marks the chosen one. */
function segmented(parent, label, options, onPick, testid) {
  const group = el('div', 'segmented', parent);
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  const buttons = options.map(([id, text]) => [id, button('', group, text, () => onPick(id), testid?.(id))]);
  return (chosen) => buttons.forEach(([id, b]) => b.setAttribute('aria-pressed', String(id === chosen)));
}

/**
 * `settings` is edited in place. `getAppearance` gives the character as it
 * stands; `onSave` receives a newly saved one. `onChange(state, previous)`
 * follows every screen switch, including the first.
 */
export function createScreens({ parent, hud, settings, getAppearance, onSave, onSettings, onChange }) {
  let state = null; // 'home' | 'creator' | 'game'
  const root = el('div', 'screens', parent);

  // ---- home
  const home = el('section', 'screen home-screen', root);
  home.id = 'home-screen';
  home.setAttribute('aria-label', 'Home');
  const content = el('div', 'home-content', home);
  const brand = el('div', 'home-brand', content);
  brand.append(createLogo());
  el('p', 'tagline', brand, 'City life. Level everything.');

  const menu = el('nav', 'home-menu', content);
  const play = button('cta primary', menu, '', () => show(loadCharacter() ? 'game' : 'creator'), 'play');
  icon('play', play);
  el('span', '', play, 'Play');
  const customize = button('cta glass', menu, '', () => show('creator'), 'customize');
  icon('person', customize);
  el('span', '', customize, 'Customize Character');
  const openSettings = button('cta glass minor', menu, '', () => setModal(true), 'settings');
  icon('settings', openSettings);
  el('span', '', openSettings, 'Settings');
  el('footer', 'credit', content, 'v0.1 · CC0 character art by Quaternius');

  // ---- settings dialog
  const modal = el('div', 'modal', home);
  modal.hidden = true;
  const dialog = el('div', 'dialog glass', modal);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'settings-title');
  el('h2', '', dialog, 'Settings').id = 'settings-title';

  const soundRow = el('div', 'setting', dialog);
  el('span', '', soundRow, 'Sound (coming soon)');
  const sound = button('switch', soundRow, '', () => change({ sound: !settings.sound }), 'sound');
  sound.setAttribute('role', 'switch');
  sound.setAttribute('aria-label', 'Sound (coming soon)');

  const qualityRow = el('div', 'setting', dialog);
  el('span', '', qualityRow, 'Graphics quality');
  const markQuality = segmented(qualityRow, 'Graphics quality', QUALITIES, (quality) => change({ quality }), (id) => `quality-${id}`);
  el('p', 'hint', dialog, 'Low renders at a lower resolution, with softer shadows and no bloom.');
  const closeSettings = button('cta primary', dialog, 'Close', () => setModal(false), 'settings-close');
  modal.addEventListener('click', (e) => {
    if (e.target === modal) setModal(false);
  });

  function renderSettings() {
    sound.setAttribute('aria-checked', String(settings.sound));
    markQuality(settings.quality);
  }
  function change(patch) {
    Object.assign(settings, patch);
    saveSettings(settings);
    renderSettings();
    onSettings(settings);
  }
  function setModal(open) {
    if (modal.hidden !== open) return;
    modal.hidden = !open;
    content.inert = open;
    (open ? closeSettings : openSettings).focus({ preventScroll: true });
  }
  renderSettings();

  // ---- character creator
  const creator = el('section', 'screen creator', root);
  creator.id = 'creator-screen';
  creator.setAttribute('aria-label', 'Character creator');
  const pane = el('div', 'preview-pane', creator);
  const previewError = el('p', 'preview-error', pane);
  previewError.setAttribute('role', 'alert');

  const form = el('form', 'creator-panel glass', creator);
  form.noValidate = true;
  el('h2', '', form, 'Your character');
  const body = el('div', 'creator-body', form);

  let draft = null; // the appearance being edited
  let preview = null;

  const markGender = segmented(body, 'Character', GENDERS.map((g) => [g.id, g.label]), (gender) => edit({ gender }), (id) => `gender-${id}`);

  const swatchMarks = SWATCH_GROUPS.map(([key, title, noun]) => {
    const group = el('fieldset', 'swatch-group', body);
    el('legend', '', group, title);
    const row = el('div', 'swatches', group);
    const buttons = SWATCHES[key].map(({ hex, label }, i) => {
      const b = button('swatch', row, '', () => edit({ [key]: hex }), `${key}-${i}`);
      b.style.setProperty('--swatch', hex);
      b.setAttribute('aria-label', `${label} ${noun}`);
      b.title = label;
      return [hex, b];
    });
    return () => buttons.forEach(([hex, b]) => b.setAttribute('aria-pressed', String(hex === draft[key])));
  });

  const field = el('label', 'name-field', body);
  el('span', '', field, 'Name');
  const nameInput = el('input', '', field);
  Object.assign(nameInput, { type: 'text', maxLength: NAME_MAX, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
  nameInput.dataset.testid = 'name-input';
  const message = el('p', 'field-error', body);
  message.id = 'name-error';
  message.setAttribute('aria-live', 'polite');
  nameInput.setAttribute('aria-describedby', message.id);
  nameInput.addEventListener('input', () => edit({ name: nameInput.value }));

  const actions = el('div', 'creator-actions', form);
  button('cta glass', actions, 'Back', () => show('home'), 'back');
  const save = el('button', 'cta primary', actions, 'Save & Play');
  save.type = 'submit';
  save.dataset.testid = 'save-play';
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (nameError(draft.name)) return;
    const saved = { ...draft, name: draft.name.trim() };
    saveCharacter(saved);
    onSave(saved);
    show('game');
  });

  function renderDraft() {
    markGender(draft.gender);
    swatchMarks.forEach((mark) => mark());
    const error = nameError(draft.name);
    message.textContent = error;
    nameInput.setAttribute('aria-invalid', String(Boolean(error)));
    save.disabled = Boolean(error);
  }
  function edit(patch) {
    Object.assign(draft, patch);
    renderDraft();
    preview?.show(draft);
  }
  const showPreviewError = (text) => { previewError.textContent = text; };

  function openCreator() {
    draft = { ...getAppearance() };
    nameInput.value = draft.name;
    renderDraft();
    body.scrollTop = 0;
    showPreviewError('');
    try {
      preview = createCreatorPreview(pane, { onError: showPreviewError });
      preview.show(draft);
    } catch (error) {
      console.error('Could not start the character preview:', error);
      showPreviewError('The 3D preview is not available here. Your choices will still be saved.');
    }
  }
  function closeCreator() {
    preview?.dispose();
    preview = null;
  }

  // ---- switching
  function show(name) {
    if (!['home', 'creator', 'game'].includes(name)) throw new Error(`Unknown screen "${name}"`);
    if (name === state) return;
    const previous = state;
    if (previous === 'creator') closeCreator();
    if (previous === 'home') setModal(false);
    document.activeElement?.blur(); // so Enter can't press a button that has gone
    state = name;
    home.hidden = name !== 'home';
    creator.hidden = name !== 'creator';
    hud.hidden = name !== 'game';
    if (name === 'creator') openCreator();
    onChange(name, previous);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (state === 'creator') show('home');
    else if (state === 'home') setModal(false);
  });

  show('home');

  return {
    show,
    get state() { return state; },
  };
}
