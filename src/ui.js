// HUD: toggleable panels, status chip, message log and floating text.
import { SKILLS, MAX_LEVEL } from './skills.js';
import { ITEMS, SLOTS } from './inventory.js';

const LOG_LIMIT = 40;
const COMPACT = '(max-width: 700px), (max-height: 520px)'; // keep in step with style.css

function el(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

function button(className, parent, text, onClick) {
  const b = el('button', className, parent, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

export function createUI(root, { skills, inventory, onResetCamera }) {
  const compact = () => window.matchMedia(COMPACT).matches;

  const top = el('header', 'topbar', root);
  const brand = el('div', 'chip brand', top);
  el('strong', '', brand, 'Scapr');
  const total = el('span', '', brand);
  button('chip tool', top, '🧭', onResetCamera).setAttribute('aria-label', 'Reset camera');

  const status = el('div', 'status chip', root);
  const statusText = el('span', '', status);
  const statusFill = el('i', '', el('div', 'bar', status));
  status.hidden = true;

  const floats = el('div', 'floats', root);
  const dock = el('div', 'dock', root);
  const logPanel = el('section', 'panel logpanel', dock);
  const side = el('div', 'side', dock);

  // Skills panel
  const skillsPanel = el('section', 'panel skills', side);
  el('h2', '', skillsPanel, 'Skills');
  const skillGrid = el('div', 'skillgrid', skillsPanel);
  const skillRows = new Map(SKILLS.map((skill) => {
    const row = el('div', `skill${skill.active ? '' : ' locked'}`, skillGrid);
    el('span', 'icon', row, skill.icon);
    el('span', 'name', row, skill.name);
    const level = el('b', '', row);
    const fill = el('i', '', el('div', 'bar', row));
    const detail = el('small', '', row);
    return [skill.id, { skill, row, level, fill, detail }];
  }));

  function renderSkill(id) {
    const { skill, row, level, fill, detail } = skillRows.get(id);
    const s = skills.get(id);
    level.textContent = s.level;
    fill.style.width = `${s.progress * 100}%`;
    if (!skill.active) detail.textContent = 'Coming soon';
    else detail.textContent = s.level >= MAX_LEVEL ? `${s.xp} XP` : `${s.xp} XP · ${s.toNext} to go`;
    row.title = `${skill.name}: level ${s.level}, ${s.xp} XP`;
    total.textContent = `Total level ${skills.total()}`;
  }
  SKILLS.forEach((s) => renderSkill(s.id));
  skills.onChange(renderSkill);

  // Inventory panel
  const bag = el('section', 'panel bag', side);
  const bagHead = el('h2', '', bag, 'Bag');
  const bagCount = el('span', '', bagHead);
  const slotGrid = el('div', 'slots', bag);
  const actions = el('div', 'actions', bag);
  const itemLabel = el('span', '', actions);
  let selected = -1;
  const dropOne = button('action', actions, 'Drop', () => {
    if (selected < 0 || !inventory.slots[selected]) return;
    const index = selected;
    selected = -1;
    log(`You drop the ${ITEMS[inventory.remove(index)].name.toLowerCase()}.`);
  });
  const dropAll = button('action', actions, 'Drop all', () => {
    selected = -1;
    inventory.clear();
    log('You empty your bag.');
  });
  const slots = Array.from({ length: SLOTS }, (_, index) =>
    button('slot', slotGrid, '', () => {
      selected = inventory.slots[index] && selected !== index ? index : -1;
      renderBag();
    }));

  function renderBag() {
    slots.forEach((slot, index) => {
      const item = inventory.slots[index];
      if (slot.dataset.item !== (item ?? '')) {
        slot.dataset.item = item ?? '';
        slot.innerHTML = item ? ITEMS[item].icon : ''; // static markup from ITEMS
        slot.setAttribute('aria-label', item ? ITEMS[item].name : 'Empty slot');
      }
      slot.classList.toggle('selected', index === selected);
    });
    const count = inventory.count();
    bagCount.textContent = `${count}/${SLOTS}`;
    bagCount.classList.toggle('full', count === SLOTS);
    itemLabel.textContent = selected >= 0 ? ITEMS[inventory.slots[selected]].name : 'Tap an item';
    dropOne.disabled = selected < 0;
    dropAll.disabled = count === 0;
  }
  renderBag();
  inventory.onChange(renderBag);

  // Message log
  el('h2', '', logPanel, 'Messages');
  const lines = el('ol', '', logPanel);
  lines.setAttribute('aria-live', 'polite');

  // Panel toggles. Only messages start open, and only on large screens.
  // Small screens show one panel at a time.
  const openByDefault = (key) => key === 'log' && !compact();
  const toolbar = el('nav', 'toolbar', root);
  const panels = {
    log: { node: logPanel, label: '💬 Log' },
    skills: { node: skillsPanel, label: '📊 Skills' },
    bag: { node: bag, label: '🎒 Bag' },
  };
  function setOpen(key, open) {
    const p = panels[key];
    p.node.hidden = !open;
    p.button.setAttribute('aria-pressed', String(open));
    if (key === 'log' && open) lines.scrollTop = lines.scrollHeight;
  }
  for (const [key, p] of Object.entries(panels)) {
    p.button = button('toggle', toolbar, p.label, () => {
      const open = p.node.hidden;
      if (open && compact()) Object.keys(panels).forEach((other) => setOpen(other, false));
      setOpen(key, open);
    });
    setOpen(key, openByDefault(key));
  }
  // Re-apply the default layout when rotating or resizing across the breakpoint.
  window.matchMedia(COMPACT).addEventListener('change', () => {
    Object.keys(panels).forEach((key) => setOpen(key, openByDefault(key)));
  });

  // On compact screens the latest message flashes above the toolbar.
  const toast = el('div', 'toast', root);
  let toastTimer = 0;

  /** tone: '' | 'good' | 'warn' */
  function log(message, tone = '') {
    el('li', tone, lines, message);
    while (lines.children.length > LOG_LIMIT) lines.firstChild.remove();
    lines.scrollTop = lines.scrollHeight;
    toast.textContent = message;
    toast.className = `toast show ${tone}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function setStatus(text, progress = 0) {
    status.hidden = !text;
    if (!text) return;
    if (statusText.textContent !== text) statusText.textContent = text;
    statusFill.style.width = `${progress * 100}%`;
  }

  /** Rising text at a screen position. */
  function floatText(text, x, y, kind = '') {
    const node = el('div', `float ${kind}`, floats, text);
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.addEventListener('animationend', () => node.remove());
  }

  return { log, setStatus, floatText };
}
