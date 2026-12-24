// HUD: dock, panels, cash, wanted heat, active job card, driving controls,
// message feed, status chip, toasts and floating XP text.
import { SKILLS, MAX_LEVEL, MAX_XP, MAX_TOTAL_LEVEL } from './skills.js';
import { SLOTS } from './inventory.js';
import { ITEMS } from './items.js';
import { LOG_LIMIT, history, log, onMessage } from './messages.js';
import { createMarket } from './market.js';
import { createQuestList } from './quests/panel.js';
import { button, el, icon } from './dom.js';
import { ICONS } from './icons.js';

const FEED_LINES = 4;
const COMPACT = '(max-width: 860px), (max-height: 520px)';

const number = new Intl.NumberFormat('en-US');
const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });

export function createUI(root, {
  skills, inventory, quests, economy, membership,
  onHome, onOpenCity, onOpenExchange, onOpenMembers, onUseItem, onCancelJob,
  onDriveToggle, onDriveControl, onHorn,
}) {
  const query = window.matchMedia(COMPACT);

  const nameplate = el('div', 'nameplate', root);
  nameplate.hidden = true;

  const top = el('header', 'topbar', root);
  const brand = el('div', 'glass brand', top);
  icon('brand', brand, 'logo');
  const title = el('div', '', brand);
  el('strong', '', title, 'SCAPER');
  const subtitle = el('span', '', title);
  const who = el('em', '', subtitle);
  const total = el('span', 'topbar-total', subtitle);
  total.dataset.testid = 'topbar-total-level';

  // Cash balance pill (always visible, never truncates)
  const cashBtn = button('glass cash', top, '', () => onOpenCity?.('mart'));
  cashBtn.dataset.testid = 'cash-pill';
  cashBtn.title = 'Open City Mart & Economy';
  const cashText = el('strong', '', cashBtn, `$${number.format(economy?.cash ?? 0)}`);

  function renderCash() {
    if (economy) cashText.textContent = `$${number.format(economy.cash)}`;
  }
  economy?.onChange(renderCash);

  // Wanted / Heat stars + evasion bar
  const heatBox = el('div', 'glass heat', top);
  heatBox.dataset.testid = 'heat-hud';
  heatBox.hidden = true;
  const heatStars = el('div', 'heat-stars', heatBox);
  const starNodes = [0, 1, 2].map(() => {
    const s = el('span', 'h-star', heatStars);
    s.innerHTML = ICONS.star;
    return s;
  });
  const heatBar = el('div', 'bar heat-bar', heatBox);
  const heatFill = el('i', '', heatBar);
  let heatKey = '';

  /** Runs every frame while wanted, so nothing is touched unless it changed. */
  function setHeat(state) {
    const stars = state?.stars ?? 0;
    const busting = stars > 0 && state.bustProgress > 0.02;
    const evading = stars > 0 && !busting && !state.seen && state.evadeDuration > 0;
    const part = busting ? state.bustProgress : evading ? 1 - state.evadeTimer / state.evadeDuration : 0;
    const percent = Math.round(Math.max(0, Math.min(1, part)) * 100);
    const key = `${stars}:${busting}:${evading}:${percent}`;
    if (key === heatKey) return;
    heatKey = key;
    heatBox.hidden = stars <= 0;
    if (stars <= 0) return;
    starNodes.forEach((n, i) => n.classList.toggle('lit', i < stars));
    heatBox.classList.toggle('evading', evading);
    heatBox.classList.toggle('busting', busting);
    heatBox.title = busting ? 'Boxed in: get moving!' : evading ? 'Out of sight: losing them' : 'Metro Patrol can see you';
    heatFill.style.width = `${percent}%`;
  }

  // Active job objective card below topbar
  const jobCard = el('div', 'glass job-card', root);
  jobCard.dataset.testid = 'job-card';
  jobCard.hidden = true;
  const jobInfo = el('div', 'job-info', jobCard);
  const jobTitle = el('strong', '', jobInfo);
  const jobHint = el('small', '', jobInfo);
  const jobTimer = el('span', 'job-timer', jobCard);
  const jobCancel = button('close', jobCard, '', () => onCancelJob?.());
  jobCancel.setAttribute('aria-label', 'Cancel active job');
  icon('close', jobCancel);

  function setJob(job) {
    jobCard.hidden = !job;
    if (!job) return;
    jobTitle.textContent = job.title;
    jobHint.textContent = job.hint ?? '';
    if (job.timer > 0) {
      jobTimer.hidden = false;
      jobTimer.textContent = `${Math.ceil(job.timer)}s`;
    } else {
      jobTimer.hidden = true;
    }
  }

  // Top right: minimap corner
  const corner = el('div', 'minimap', root);

  const status = el('div', 'status glass', root);
  const statusIcon = el('span', 'icon', status);
  const statusBody = el('div', '', status);
  const statusText = el('span', '', statusBody);
  const statusFill = el('i', '', el('div', 'bar', statusBody));
  status.hidden = true;

  // Driving HUD (enter/exit pill, speedometer, horn, touch controls)
  const driveHud = el('div', 'drive-hud', root);
  driveHud.hidden = true;
  const driveRow = el('div', 'drive-row', driveHud);
  const driveBtn = button('glass drive-pill', driveRow, 'Get in (E)', () => onDriveToggle?.());
  driveBtn.dataset.testid = 'drive-toggle';
  const speedChip = el('div', 'glass speed-chip', driveRow);
  speedChip.dataset.testid = 'speed-readout';
  speedChip.hidden = true;
  const speedVal = el('strong', '', speedChip, '0');
  el('small', '', speedChip, 'km/h');
  const hornBtn = button('glass horn-btn', driveRow, 'Horn', () => onHorn?.());
  hornBtn.hidden = true;
  hornBtn.setAttribute('aria-label', 'Horn');

  const drivePad = el('div', 'drive-pad', driveHud);
  drivePad.hidden = true;
  const heldButtons = [];
  const bindHold = (btn, key) => {
    btn.type = 'button';
    btn.setAttribute('aria-label', btn.textContent);
    heldButtons.push(btn);
    const start = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      btn.setPointerCapture?.(e.pointerId);
      onDriveControl?.(key, true);
      btn.classList.add('held');
    };
    const end = (e) => {
      e.preventDefault();
      onDriveControl?.(key, false);
      btn.classList.remove('held');
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  const holdButton = (className, parent, text, key) => {
    const btn = el('button', className, parent, text);
    bindHold(btn, key);
    return btn;
  };

  const steerTrack = el('div', 'glass steer-rocker', drivePad);
  steerTrack.dataset.testid = 'steer-rocker';
  steerTrack.setAttribute('role', 'slider');
  steerTrack.setAttribute('aria-label', 'Steer');
  steerTrack.setAttribute('aria-valuemin', '-1');
  steerTrack.setAttribute('aria-valuemax', '1');
  steerTrack.setAttribute('aria-valuenow', '0');
  const steerKnob = el('span', 'steer-knob', steerTrack);
  steerKnob.textContent = 'Steer';

  const applySteer = (clientX) => {
    const rect = steerTrack.getBoundingClientRect();
    const inset = 22;
    const span = Math.max(1, rect.width - inset * 2);
    const along = Math.max(0, Math.min(1, (clientX - rect.left - inset) / span));
    const steer = 1 - along * 2;
    onDriveControl?.('steer', steer);
    steerTrack.setAttribute('aria-valuenow', steer.toFixed(2));
    steerKnob.style.left = `${(0.5 - steer * 0.3) * 100}%`;
  };
  const releaseSteer = () => {
    onDriveControl?.('steer', 0);
    steerTrack.setAttribute('aria-valuenow', '0');
    steerKnob.style.left = '50%';
    steerTrack.classList.remove('held');
  };
  let steerPointer = null;
  steerTrack.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    steerPointer = e.pointerId;
    steerTrack.setPointerCapture?.(e.pointerId);
    steerTrack.classList.add('held');
    applySteer(e.clientX);
  });
  steerTrack.addEventListener('pointermove', (e) => {
    if (e.pointerId !== steerPointer) return;
    applySteer(e.clientX);
  });
  const endSteer = (e) => {
    if (e.pointerId !== steerPointer) return;
    steerPointer = null;
    releaseSteer();
  };
  steerTrack.addEventListener('pointerup', endSteer);
  steerTrack.addEventListener('pointercancel', endSteer);
  steerTrack.addEventListener('contextmenu', (e) => e.preventDefault());

  const pedalGroup = el('div', 'pad-group', drivePad);
  holdButton('glass pad-btn', pedalGroup, 'Drift', 'handbrake');
  holdButton('glass pad-btn', pedalGroup, 'Brake', 'down');
  holdButton('glass pad-btn gas', pedalGroup, 'Gas', 'up');

  function clearDriveHolds() {
    for (const btn of heldButtons) btn.classList.remove('held');
    steerPointer = null;
    releaseSteer();
  }

  const touchUi = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  let lastDriveState = '';
  function setDriveState({ driving, stopping = false, nearCar, nearCarName = '', speedKmh = 0 }) {
    const showHud = Boolean(driving || nearCar);
    const compactLabel = query.matches;
    const shortName = nearCarName && nearCarName.length > 16 ? `${nearCarName.slice(0, 15)}…` : nearCarName;
    const label = stopping ? 'Stopping…' : touchUi
      ? (driving ? 'Get out' : shortName && !compactLabel ? `Get in · ${shortName}` : 'Get in')
      : driving
        ? (compactLabel ? 'Get out' : 'Get out (E)')
        : compactLabel
          ? 'Get in'
          : shortName
            ? `Get in · ${shortName}`
            : 'Get in (E)';
    const key = `${driving ? 1 : 0}:${nearCar ? 1 : 0}:${label}:${driving ? speedKmh : 0}`;
    // Drop the driving header even when the label itself did not change.
    root.classList.toggle('driving', Boolean(driving));
    if (key === lastDriveState) return;
    const wasDriving = lastDriveState.startsWith('1:');
    lastDriveState = key;
    driveHud.hidden = !showHud;
    if (!driving && wasDriving) clearDriveHolds();
    if (!showHud) return;
    driveBtn.textContent = label;
    driveBtn.title = touchUi
      ? (driving ? 'Get out' : `Get in${nearCarName ? ` ${nearCarName}` : ''}`)
      : (driving ? 'Get out (E or F)' : `Get in${nearCarName ? ` ${nearCarName}` : ''} (E or F)`);
    speedChip.hidden = !driving;
    hornBtn.hidden = !driving;
    drivePad.hidden = !driving;
    if (driving) speedVal.textContent = String(speedKmh);
  }

  // ---- district banner
  const banner = el('div', 'banner', root);
  banner.setAttribute('role', 'status');
  const bannerCard = el('div', 'banner-card glass', banner);
  const bannerName = el('strong', '', bannerCard);
  el('i', '', bannerCard);
  const bannerSub = el('span', '', bannerCard);
  banner.addEventListener('animationend', (e) => {
    if (e.target === banner) banner.classList.remove('show');
  });

  function showBanner(name, sub) {
    bannerName.textContent = name;
    bannerSub.textContent = sub;
    banner.classList.remove('show');
    void banner.offsetWidth;
    banner.classList.add('show');
  }
  const hideBanner = () => banner.classList.remove('show');

  // ---- what the mouse is over
  const hoverTip = el('div', 'hover-tip', root);
  hoverTip.setAttribute('aria-hidden', 'true');
  hoverTip.hidden = true;
  const hoverVerb = el('span', '', hoverTip);
  const hoverName = el('b', '', hoverTip);
  function setHover(hit, at) {
    hoverTip.hidden = !hit || !at;
    if (hoverTip.hidden) return;
    if (hoverVerb.textContent !== hit.verb) hoverVerb.textContent = hit.verb;
    if (hoverName.textContent !== hit.name) hoverName.textContent = hit.name;
    hoverName.className = `tone-${hit.tone}`;
    const x = Math.min(at.x + 16, root.clientWidth - hoverTip.offsetWidth - 8);
    const y = Math.min(at.y + 18, root.clientHeight - hoverTip.offsetHeight - 8);
    hoverTip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }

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

  // ---- the 3-column by 8-row Skills panel (24 skills: 15 free + 9 members)
  const skillsPanel = panel('skills', 'Skills', sideSlot);
  const skillsGrid = el('div', 'skills-grid', skillsPanel.body);
  skillsGrid.dataset.testid = 'skills-grid';

  // Live XP-to-next-level tooltip panel inside the Skills tab
  const skillTip = el('div', 'skill-tooltip', skillsPanel.node);
  skillTip.dataset.testid = 'skill-tooltip';
  const tipHead = el('div', 'tip-head', skillTip);
  const tipTitle = el('strong', '', tipHead, 'Select or hover a skill');
  const tipTag = el('span', 'tip-tag', tipHead, '');
  const tipStats = el('div', 'tip-stats', skillTip, '15 Free skills + 9 Members skills (cap Lv 99 / 200M XP)');
  const tipDesc = el('small', 'tip-desc', skillTip, 'Click any locked Members skill to view Membership.');

  // Classic Total Level footer bar + Members button
  const skillsFooter = el('div', 'skills-footer', skillsPanel.node);
  const totalWrap = el('div', 'skills-total-wrap', skillsFooter);
  const totalLevelText = el('strong', '', totalWrap, `Total: ${skills.total()} / ${number.format(MAX_TOTAL_LEVEL)}`);
  totalLevelText.dataset.testid = 'skills-total-level';
  const totalXpText = el('small', '', totalWrap, `${number.format(skills.totalXp())} XP`);
  const memberBtn = button('action sm members-pill', skillsFooter, 'Members ★', () => onOpenMembers?.(''));
  memberBtn.dataset.testid = 'skills-members-btn';

  let focusedSkillId = 'hitpoints';

  function renderTooltip(id) {
    const skill = SKILLS.find((x) => x.id === id) ?? SKILLS[0];
    if (!skill) return;
    focusedSkillId = skill.id;
    const s = skills.get(skill.id);
    tipTitle.textContent = `${skill.name} — Lv ${s.level}/${MAX_LEVEL}`;
    if (skill.members) {
      tipTag.textContent = s.locked ? 'Members · Locked' : 'Members ★';
      tipTag.className = `tip-tag ${s.locked ? 'locked' : 'member'}`;
    } else {
      tipTag.textContent = 'Free';
      tipTag.className = 'tip-tag free';
    }
    if (s.locked) {
      tipStats.textContent = `XP: ${number.format(s.xp)} · Locked (Connect Solana wallet to train)`;
    } else if (s.level >= MAX_LEVEL) {
      tipStats.textContent = `XP: ${number.format(s.xp)} / ${number.format(MAX_XP)} (Max level 99)`;
    } else {
      tipStats.textContent = `XP: ${number.format(s.xp)} · Next level: ${number.format(s.toNext)} XP`;
    }
    tipDesc.textContent = skill.desc;
  }

  const skillCells = new Map(SKILLS.map((skill) => {
    const cell = button(`skill-cell ${skill.id}${skill.members ? ' members' : ''}`, skillsGrid, '', () => {
      renderTooltip(skill.id);
      if (skills.isLocked(skill.id)) {
        onOpenMembers?.(skill.name);
      }
    });
    cell.dataset.skill = skill.id;
    cell.dataset.members = skill.members ? '1' : '0';
    cell.addEventListener('pointerenter', () => renderTooltip(skill.id));
    cell.addEventListener('focus', () => renderTooltip(skill.id));

    icon(skill.id, cell, 's-ico');
    const levelWrap = el('div', 's-meta', cell);
    const levelNum = el('b', 's-lv', levelWrap, '1');
    const nameShort = el('span', 's-name', levelWrap, skill.name);
    const prog = el('i', 's-bar', el('span', 's-track', cell));
    if (skill.members) {
      const star = el('span', 'm-star', cell);
      star.innerHTML = ICONS.star;
      star.title = 'Members skill';
    }
    const lockBadge = el('span', 'm-lock', cell);
    lockBadge.innerHTML = ICONS.lock;
    lockBadge.hidden = true;
    return [skill.id, { skill, cell, levelNum, nameShort, prog, lockBadge }];
  }));

  function updateTotals() {
    const t = skills.total();
    const xpTotal = skills.totalXp();
    total.textContent = `Total level ${t}`;
    skillsPanel.extra.textContent = `${t} / ${number.format(MAX_TOTAL_LEVEL)}`;
    totalLevelText.textContent = `Total: ${t} / ${number.format(MAX_TOTAL_LEVEL)}`;
    totalXpText.textContent = `${number.format(xpTotal)} Total XP`;
    const isMem = Boolean(membership?.isMember);
    memberBtn.textContent = isMem ? 'Member ★' : 'Members ★';
    memberBtn.classList.toggle('active', isMem);
  }

  function renderSkill(id) {
    const entry = skillCells.get(id);
    if (!entry) return;
    const { skill, cell, levelNum, prog, lockBadge } = entry;
    const s = skills.get(id);
    cell.classList.toggle('locked', s.locked);
    cell.classList.toggle('maxed', s.level >= MAX_LEVEL);
    levelNum.textContent = String(s.level);
    prog.style.width = `${s.locked ? 0 : Math.round(s.progress * 100)}%`;
    lockBadge.hidden = !s.locked;
    const nextStr = s.level >= MAX_LEVEL
      ? `Max Lv 99 (${number.format(s.xp)} / ${number.format(MAX_XP)} XP)`
      : `${number.format(s.toNext)} XP to Lv ${s.level + 1}`;
    cell.title = `${skill.name}${skill.members ? ' (Members)' : ''} · Lv ${s.level}/${MAX_LEVEL} · ${number.format(s.xp)} XP · ${s.locked ? 'Locked' : nextStr}`;
    cell.setAttribute('aria-label', cell.title);
    updateTotals();
    if (focusedSkillId === id) renderTooltip(id);
  }

  function refreshSkills() {
    SKILLS.forEach((s) => renderSkill(s.id));
    updateTotals();
    renderTooltip(focusedSkillId);
  }
  refreshSkills();
  skills.onChange(renderSkill);

  // ---- bag (with Use button for cooked food, Focus Tonic & Signal Scrambler)
  const bag = panel('bag', 'Bag', sideSlot);
  const slotGrid = el('div', 'slots', bag.body);
  const actions = el('div', 'actions', bag.node);
  const itemLabel = el('span', '', actions);
  let selected = -1;
  const held = () => inventory.slots[selected];
  const useBtn = button('action primary', actions, 'Use', () => {
    if (!held()) return;
    onUseItem?.(held().id);
  });
  const examine = button('action', actions, 'Info', () => {
    if (held()) notice(ITEMS[held().id].examine);
  });
  const dropOne = button('action', actions, 'Drop', () => {
    if (!held()) return;
    const index = selected;
    selected = -1;
    log(`You drop the ${ITEMS[inventory.remove(index).id].name.toLowerCase()}.`);
  });
  const dropAll = button('action danger', actions, 'Clear', () => {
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
        slot.innerHTML = entry ? (ICONS[entry.id] ?? '') : '';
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
    const usable = Boolean(chosen && (chosen.edible || held().id === 'signal_jammer'));
    useBtn.disabled = !usable;
    examine.disabled = dropOne.disabled = !held();
    dropAll.disabled = count === 0;
  }
  renderBag();
  inventory.onChange(renderBag);

  // ---- quests
  const questList = createQuestList(panel('quests', 'Quests', sideSlot), quests);

  // ---- market (live ticker preview + button to open Live Exchange)
  const market = createMarket();
  const marketPanel = panel('market', 'Market', sideSlot);
  el('span', 'badge', marketPanel.extra, 'Live');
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
  const openExBtn = button('cta primary market-cta', marketPanel.body, 'Open Live Exchange', () => onOpenExchange?.());
  openExBtn.dataset.testid = 'open-exchange-btn';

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

  // ---- message log & feed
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

  const settings = panel('settings', 'Settings', sideSlot);

  // ---- 8-button dock (City Hub + Skills, Bag, Quests, Market, Log, Settings, Home)
  const dock = el('nav', 'dock glass', root);
  const cityBtn = button('app', dock, '', () => onOpenCity?.('jobs'));
  cityBtn.dataset.testid = 'city-button';
  icon('jobs', cityBtn, 'glyph city');
  el('span', 'label', cityBtn, 'City');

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
    root.classList.toggle('log-open', !panels.log.node.hidden);
    syncPanelOpen();
    if (!open) closers.get(key)?.();
  }
  let cityOpen = false;
  function syncPanelOpen() {
    const dockOpen = Object.values(panels).some((other) => !other.node.hidden);
    root.classList.toggle('panel-open', cityOpen || dockOpen);
  }
  function setCityOpen(open) {
    cityOpen = Boolean(open);
    syncPanelOpen();
  }
  const closers = new Map();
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

  const closeAll = () => Object.keys(panels).forEach((key) => show(key, false));
  closeAll();
  query.addEventListener('change', closeAll);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  history.forEach(addLine);
  onMessage(addLine);

  function showToast(message, tone = '') {
    toast.textContent = message;
    toast.className = `toast glass show ${tone}`;
    clearTimeout(toastTimer);
    const compactDrive = root.classList.contains('driving') && query.matches;
    toastTimer = setTimeout(() => toast.classList.remove('show'), compactDrive ? 1600 : 2600);
  }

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
    const percent = Math.round(progress * 100);
    if (percent === statusPercent) return;
    statusPercent = percent;
    statusFill.style.width = `${percent}%`;
  }

  function floatText(text, x, y, kind = '', skill = '') {
    const node = el('div', `float ${kind}`, floats);
    if (skill) icon(skill, node);
    el('span', '', node, text);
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
  function placeNameplate(spot) {
    if (nameplate.hidden === Boolean(spot)) nameplate.hidden = !spot;
    if (!spot || (Math.abs(spot.x - nameX) < 0.1 && Math.abs(spot.y - nameY) < 0.1)) return;
    nameX = spot.x;
    nameY = spot.y;
    nameplate.style.transform = `translate(${nameX.toFixed(1)}px, ${nameY.toFixed(1)}px) translate(-50%, -100%)`;
  }

  const openPanel = (key, open = true) => {
    if (!panels[key]) return false;
    setOpen(key, open);
    return true;
  };

  return {
    topbar: top, corner, market, questList, settingsPanel: settings,
    onPanelClose: (key, fn) => closers.set(key, fn),
    toast: showToast, notice, setStatus, floatText, setPlayerName, placeNameplate,
    setHover, setHeat, setJob, setDriveState, setCityOpen, refreshSkills,
    showBanner, hideBanner, openPanel, closePanels: closeAll,
  };
}
