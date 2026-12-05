// HUD: dock, panels, message feed, status chip, toasts and floating text.
import { SKILLS, MAX_LEVEL } from './skills.js';
import { SLOTS } from './inventory.js';
import { ITEMS } from './items.js';
import { LOG_LIMIT, history, log, onMessage } from './messages.js';
import { createMarket } from './market.js';
import { createQuestList } from './quests/panel.js';
import { button, el, icon } from './dom.js';
import { ICONS } from './icons.js';

const FEED_LINES = 4;
const COMPACT = '(max-width: 860px), (max-height: 520px)'; // keep in step with style.css

const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

export function createUI(root, { skills, inventory, quests, onHome }) {
  const query = window.matchMedia(COMPACT);

  // Follows the player's head. First in the HUD, so everything else covers it.
  const nameplate = el('div', 'nameplate', root);
  nameplate.hidden = true;

  const top = el('header', 'topbar', root);
  const brand = el('div', 'glass brand', top);
  icon('brand', brand, 'logo');
  const title = el('div', '', brand);
  el('strong', '', title, 'SCAPER');
  const subtitle = el('span', '', title);
  const who = el('em', '', subtitle);
  const total = el('span', '', subtitle);

  // Top right: filled by minimap.js. Early in the HUD, so panels draw over it.
  const corner = el('div', 'minimap', root);

  const status = el('div', 'status glass', root);
  const statusIcon = el('span', 'icon', status);
  const statusBody = el('div', '', status);
  const statusText = el('span', '', statusBody);
  const statusFill = el('i', '', el('div', 'bar', statusBody));
  status.hidden = true;

  // ---- district banner (before the panels, so an open panel draws over it)
  const banner = el('div', 'banner', root);
  banner.setAttribute('role', 'status');
  const bannerCard = el('div', 'banner-card glass', banner);
  const bannerName = el('strong', '', bannerCard);
  el('i', '', bannerCard);
  const bannerSub = el('span', '', bannerCard);
  banner.addEventListener('animationend', (e) => {
    if (e.target === banner) banner.classList.remove('show');
  });

  function showBanner(name, subtitle) {
    bannerName.textContent = name;
    bannerSub.textContent = subtitle;
    banner.classList.remove('show');
    void banner.offsetWidth; // restart the animation
    banner.classList.add('show');
  }

  /** Drop a banner part way through, so it does not replay when the HUD returns. */
  const hideBanner = () => banner.classList.remove('show');

  const floats = el('div', 'floats', root);
  const area = el('div', 'panels', root);
  const logSlot = el('div', 'slot-left', area);
  const sideSlot = el('div', 'slot-right', area);

  const panels = {};
  function panel(key, label, parent) {
    const node = el('section', `panel glass ${key}`, parent);
    node.id = `panel-${key}`;
    node.setAttribute('aria-label', label);
    const head = el('div', 'panel-head', node);
    el('h2', '', head, label);
    const extra = el('span', 'extra', head);
    const close = button('close', head, '', () => setOpen(key, false));
    close.setAttribute('aria-label', `Close ${label}`);
    icon('close', close);
    panels[key] = { node, label };
    return { node, extra, body: el('div', 'panel-body', node) };
  }

  // ---- skills
  const skillsPanel = panel('skills', 'Skills', sideSlot);
  const skillRows = new Map(SKILLS.map((skill) => {
    const row = el('div', `skill ${skill.id}${skill.active ? '' : ' locked'}`, skillsPanel.body);
    icon(skill.id, row, 'tile');
    const info = el('div', 'info', row);
    const line = el('div', 'line', info);
    el('span', 'name', line, skill.name);
    const level = el('b', '', line);
    const fill = el('i', '', el('div', 'bar', info));
    const detail = el('small', '', info);
    return [skill.id, { skill, row, level, fill, detail }];
  }));

  function renderSkill(id) {
    const { skill, row, level, fill, detail } = skillRows.get(id);
    const s = skills.get(id);
    level.textContent = skill.active ? `Lv ${s.level}` : '';
    if (!skill.active && !level.firstChild) icon('lock', level, 'lock');
    fill.style.width = `${skill.active ? s.progress * 100 : 0}%`;
    if (!skill.active) detail.textContent = 'Coming soon';
    else if (s.level >= MAX_LEVEL) detail.textContent = `${number.format(s.xp)} XP`;
    else detail.textContent = `${number.format(s.xp)} XP · ${number.format(s.toNext)} to go`;
    row.title = `${skill.name}: level ${s.level}, ${s.xp} XP`;
    total.textContent = `Total level ${skills.total()}`;
  }
  SKILLS.forEach((s) => renderSkill(s.id));
  skills.onChange(renderSkill);

  // ---- bag
  const bag = panel('bag', 'Bag', sideSlot);
  const slotGrid = el('div', 'slots', bag.body);
  const actions = el('div', 'actions', bag.node);
  const itemLabel = el('span', '', actions);
  let selected = -1;
  const held = () => inventory.slots[selected];
  const examine = button('action', actions, 'Examine', () => {
    if (held()) notice(ITEMS[held().id].examine);
  });
  const dropOne = button('action', actions, 'Drop', () => {
    if (!held()) return;
    const index = selected;
    selected = -1;
    log(`You drop the ${ITEMS[inventory.remove(index).id].name.toLowerCase()}.`);
  });
  const dropAll = button('action danger', actions, 'Drop all', () => {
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
    if (!held()) selected = -1;
    slots.forEach((slot, index) => {
      const entry = inventory.slots[index];
      const key = entry ? `${entry.id}:${entry.qty}` : '';
      if (slot.dataset.item !== key) {
        const item = entry && ITEMS[entry.id];
        slot.dataset.item = key;
        slot.innerHTML = entry ? ICONS[entry.id] : ''; // static markup
        if (item?.stackable) el('b', 'qty', slot, compact.format(entry.qty));
        const label = item?.stackable ? `${item.name} x ${number.format(entry.qty)}` : item?.name;
        slot.setAttribute('aria-label', label ?? 'Empty slot');
        slot.title = label ?? '';
      }
      slot.classList.toggle('selected', index === selected);
    });
    const count = inventory.count();
    bag.extra.textContent = `${count}/${SLOTS}`;
    bag.extra.classList.toggle('full', count === SLOTS);
    const chosen = held() && ITEMS[held().id];
    if (!chosen) itemLabel.textContent = 'Select an item';
    else itemLabel.textContent = chosen.stackable ? `${chosen.name} x ${number.format(held().qty)}` : chosen.name;
    examine.disabled = dropOne.disabled = !held();
    dropAll.disabled = count === 0;
  }
  renderBag();
  inventory.onChange(renderBag);

  // ---- quests
  const questList = createQuestList(panel('quests', 'Quests', sideSlot), quests);

  // ---- market (placeholder)
  const market = createMarket();
  const marketPanel = panel('market', 'Market', sideSlot);
  el('span', 'badge', marketPanel.extra, 'Play money');
  const rows = market.tickers.map((t) => {
    const row = el('div', 'ticker', marketPanel.body);
    const id = el('div', 'id', row);
    el('b', '', id, t.symbol);
    el('small', '', id, `${t.name} · ${t.kind}`);
    const spark = el('span', 'spark', row);
    spark.innerHTML = '<svg viewBox="0 0 64 24" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg>';
    const quote = el('div', 'quote', row);
    return { row, line: spark.querySelector('polyline'), price: el('b', '', quote), change: el('small', '', quote) };
  });
  el('p', 'note', marketPanel.body, 'Simulated prices. No real value. Trading is coming soon.');

  function renderMarket() {
    if (marketPanel.node.hidden) return;
    market.tickers.forEach((t, k) => {
      const { row, line, price, change } = rows[k];
      const low = Math.min(...t.history);
      const span = Math.max(...t.history) - low || 1;
      line.setAttribute('points', t.history
        .map((v, n) => `${((n / (t.history.length - 1)) * 64).toFixed(1)},${(22 - ((v - low) / span) * 20).toFixed(1)}`)
        .join(' '));
      const percent = (t.price / t.open - 1) * 100;
      row.classList.toggle('down', percent < 0);
      price.textContent = `$${t.price.toFixed(t.price < 10 ? 3 : 2)}`;
      change.textContent = `${percent < 0 ? '▼' : '▲'} ${Math.abs(percent).toFixed(2)}%`;
    });
  }
  market.onTick(renderMarket);

  // ---- message log, and the short-lived feed of its newest lines
  const logPanel = panel('log', 'Log', logSlot);
  const lines = el('ol', '', logPanel.body);
  lines.setAttribute('aria-live', 'polite');
  const feed = el('ol', 'feed', root);
  feed.setAttribute('aria-hidden', 'true');

  function addLine({ text, kind }) {
    el('li', kind, lines, text);
    while (lines.children.length > LOG_LIMIT) lines.firstChild.remove();
    followLog();
    const fresh = el('li', kind, feed, text);
    fresh.addEventListener('animationend', () => fresh.remove());
    while (feed.children.length > FEED_LINES) feed.firstChild.remove();
  }

  // ---- settings: filled by settingsPanel.js
  const settings = panel('settings', 'Settings', sideSlot);

  // ---- dock. Large screens keep the log beside one other panel; small screens
  // show a single panel at a time.
  const dock = el('nav', 'dock glass', root);
  for (const key of ['skills', 'bag', 'quests', 'market', 'log', 'settings']) {
    const p = panels[key];
    p.button = button('app', dock, '', () => setOpen(key, p.node.hidden));
    p.button.setAttribute('aria-controls', p.node.id);
    icon(key, p.button, `glyph ${key}`);
    el('span', 'label', p.button, p.label);
  }
  const home = button('app', dock, '', onHome);
  home.dataset.testid = 'home-button';
  icon('home', home, 'glyph home');
  el('span', 'label', home, 'Home');

  function show(key, open) {
    const p = panels[key];
    p.node.hidden = !open;
    p.button.setAttribute('aria-pressed', String(open));
    // The feed gets out of the way of the log, and of sheets on small screens.
    root.classList.toggle('log-open', !panels.log.node.hidden);
    root.classList.toggle('panel-open', Object.values(panels).some((other) => !other.node.hidden));
    if (!open) closers.get(key)?.();
  }
  const closers = new Map(); // panel key -> told when that panel is put away
  function setOpen(key, open) {
    if (open) {
      for (const other of Object.keys(panels)) {
        if (other !== key && (query.matches || (key !== 'log' && other !== 'log'))) show(other, false);
      }
    }
    show(key, open);
    if (!open) return;
    if (key === 'log') followLog();
    if (key === 'market') renderMarket();
  }

  const toast = el('div', 'toast glass', root);
  toast.setAttribute('aria-hidden', 'true');
  let toastTimer = 0;

  /** Scroll to the newest line, trimming the view so the top line is whole. */
  function followLog() {
    if (logPanel.node.hidden) return;
    const { body } = logPanel;
    body.style.maxHeight = '';
    const overflow = body.scrollHeight - body.clientHeight;
    if (overflow <= 0) return;
    const first = [...lines.children].find((line) => line.offsetTop >= overflow);
    if (first) body.style.maxHeight = `${body.scrollHeight - first.offsetTop}px`;
    body.scrollTop = body.scrollHeight;
  }
  window.addEventListener('resize', followLog);

  // Every panel starts closed; messages show in the feed.
  const closeAll = () => Object.keys(panels).forEach((key) => show(key, false));
  closeAll();
  query.addEventListener('change', closeAll);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  history.forEach(addLine);
  onMessage(addLine);

  /** A brief notice for things that must not be missed. tone: '' | 'good' | 'warn' */
  function showToast(message, tone = '') {
    toast.textContent = message;
    toast.className = `toast glass show ${tone}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  /** A message the player asked for: logged, and toasted if the feed is covered. */
  function notice(message) {
    log(message);
    if (getComputedStyle(feed).visibility === 'hidden' && panels.log.node.hidden) showToast(message);
  }

  let statusSkill = '';
  let statusPercent = -1;
  function setStatus(text, progress = 0, skill = '') {
    if (status.hidden === Boolean(text)) status.hidden = !text;
    if (!text) return;
    if (statusText.textContent !== text) statusText.textContent = text;
    if (skill !== statusSkill) {
      statusSkill = skill;
      statusIcon.innerHTML = ICONS[skill] ?? '';
    }
    // Called every frame while gathering: touch the DOM only on a visible change.
    const percent = Math.round(progress * 100);
    if (percent === statusPercent) return;
    statusPercent = percent;
    statusFill.style.width = `${percent}%`;
  }

  /** Rising pill at a screen position. */
  function floatText(text, x, y, kind = '', skill = '') {
    const node = el('div', `float ${kind}`, floats);
    if (skill) icon(skill, node);
    el('span', '', node, text);
    // Keep the pill on screen even when its source is near an edge.
    const margin = Math.min(110, root.clientWidth / 2);
    node.style.left = `${Math.min(root.clientWidth - margin, Math.max(margin, x))}px`;
    node.style.top = `${Math.min(root.clientHeight - 90, Math.max(110, y))}px`;
    node.addEventListener('animationend', () => node.remove());
  }

  function setPlayerName(name) {
    who.textContent = name;
    nameplate.textContent = name;
  }

  let nameX = NaN;
  let nameY = NaN;
  /** Centre the name above a screen position, or hide it when `spot` is null. */
  function placeNameplate(spot) {
    if (nameplate.hidden === Boolean(spot)) nameplate.hidden = !spot;
    if (!spot || (Math.abs(spot.x - nameX) < 0.1 && Math.abs(spot.y - nameY) < 0.1)) return;
    nameX = spot.x;
    nameY = spot.y;
    nameplate.style.transform = `translate(${nameX.toFixed(1)}px, ${nameY.toFixed(1)}px) translate(-50%, -100%)`;
  }

  /** For tests and later features: open or close a dock panel by key. */
  const openPanel = (key, open = true) => {
    if (!panels[key]) return false;
    setOpen(key, open);
    return true;
  };

  return {
    topbar: top, corner, market, questList, settingsPanel: settings,
    /** `fn()` whenever the panel `key` is put away (or found already closed). */
    onPanelClose: (key, fn) => closers.set(key, fn),
    toast: showToast, notice, setStatus, floatText, setPlayerName, placeNameplate,
    showBanner, hideBanner, openPanel, closePanels: closeAll,
  };
}
