// City Hub modal window: Hustles & Contracts, Combat/Focus/Hacks, Artisan
// (Cooking, Smithing, Chemistry, Crafting, Firemaking), gated Members ★ board,
// Corner Mart, Motorway Motors, and Threads & Fits boutique.
import { button, el } from './dom.js';
import { createWindow } from './windows.js';
import { ITEM_PRICES, OUTFITS } from './economy.js';
import { ITEMS } from './items.js';
import { SKILL_BY_ID } from './skills.js';
import { VEHICLE_CATALOG, PAINT_SWATCHES } from './vehicles/catalog.js';
import {
  DELIVERY_ROUTES, TAXI_FARES, ODD_JOBS, VENDING_SPOTS, CAPERS,
  COMBAT_DRILLS, FOCUS_BUFFS, HACK_SPELLS,
  COOK_RECIPES, CRAFT_RECIPES, SMITH_RECIPES, CHEMISTRY_RECIPES, FIREMAKING_RECIPES,
  MEMBERS_ACTIVITIES,
} from './jobs/data.js';

const TABS = [
  ['jobs', 'Hustles'],
  ['combat', 'Combat & Hacks'],
  ['craft', 'Artisan'],
  ['members', 'Members ★'],
  ['mart', 'Mart'],
  ['motors', 'Motors'],
  ['threads', 'Fits'],
];

const MART_STOCK = ['coffee_beans', 'spices', 'circuit_kit', 'hack_charge', 'energy_drink', 'urban_herb'];
const fmt = new Intl.NumberFormat('en-US');

export function createCityPanel(root, {
  economy, inventory, skills, vehicles, jobs, police, membership, audio,
  onApplyOutfit, onOpenMembers, onXp, onNotify, onOpen, onClose,
}) {
  let activeTab = 'jobs';

  const win = createWindow(root, 'city', 'City Hub', {
    onOpen() {
      render();
      onOpen?.();
    },
    onClose,
  });

  const cashBadge = el('span', 'badge cash-badge', win.extra, '$0');
  const tabsRow = el('div', 'city-tabs', win.body);
  const tabButtons = new Map();
  for (const [id, label] of TABS) {
    const b = button('city-tab', tabsRow, label, () => {
      activeTab = id;
      audio?.play('click');
      render();
    });
    b.dataset.tab = id;
    tabButtons.set(id, b);
  }
  const content = el('div', 'city-content', win.body);
  let shownTab = '';
  let focusLine = null; // the Focus readout, updated in place while a buff drains it

  function renderJobs() {
    const active = jobs.getActive();
    if (active) {
      const box = el('div', 'city-banner', content);
      const info = el('div', '', box);
      el('strong', '', info, `Active: ${active.title}`);
      el('small', '', info, active.hint);
      button('action danger', box, 'Cancel', () => { jobs.cancelJob(); render(); });
    }
    if (police.state.stars > 0) {
      const fine = police.fineForStars();
      const heatBox = el('div', 'city-banner warn', content);
      const info = el('div', '', heatBox);
      el('strong', '', info, `Wanted Heat: ${'★'.repeat(police.state.stars)}`);
      el('small', '', info, 'Settle citation via Pay-N-Clear or outrun cruisers.');
      button('action', heatBox, `Pay $${fine}`, () => {
        const res = police.payFine();
        onNotify?.(res.ok ? `Citation cleared (-$${res.cost})!` : res.reason, res.ok ? 'good' : 'warn');
        render();
      });
    }

    el('h3', 'city-sec', content, 'Express Courier Runs');
    const delGrid = el('div', 'city-grid', content);
    for (const r of DELIVERY_ROUTES) {
      const card = el('div', 'city-card', delGrid);
      el('strong', '', card, r.title);
      el('small', '', card, `${r.pickup.label} → ${r.dropoff.label}`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${r.cash}`);
      button('action primary', foot, 'Start', () => { jobs.startDelivery(r.id); win.close(); });
    }

    el('h3', 'city-sec', content, 'Metro Taxi Fares (Requires Car)');
    const taxiGrid = el('div', 'city-grid', content);
    for (const f of TAXI_FARES) {
      const card = el('div', 'city-card', taxiGrid);
      el('strong', '', card, f.title);
      el('small', '', card, `${f.pickup.label} → ${f.dropoff.label}`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${f.cash}`);
      button('action primary', foot, 'Take Fare', () => { jobs.startTaxi(f.id); win.close(); });
    }

    el('h3', 'city-sec', content, 'Street Vending & Odd Jobs');
    const oddGrid = el('div', 'city-grid', content);
    VENDING_SPOTS.forEach((v, idx) => {
      const card = el('div', 'city-card', oddGrid);
      el('strong', '', card, `Pop-Up Stand · ${v.label}`);
      el('small', '', card, 'Draw a crowd for $58+. Hot food in your bag sells at a premium.');
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, '$58+');
      button('action', foot, 'Set Up', () => { jobs.startVending(idx); win.close(); });
    });
    for (const j of ODD_JOBS) {
      const card = el('div', 'city-card', oddGrid);
      el('strong', '', card, j.title);
      el('small', '', card, `${j.spot.label} · +${j.xp} ${SKILL_BY_ID[j.skill].name} XP`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${j.cash}`);
      button('action', foot, 'Accept', () => { jobs.startOddJob(j.id); win.close(); });
    }

    el('h3', 'city-sec', content, 'Stylized Caper Contracts (Raises Heat)');
    const capGrid = el('div', 'city-grid', content);
    const hackLv = skills.level('hacking');
    for (const c of CAPERS) {
      const card = el('div', 'city-card caper', capGrid);
      el('strong', '', card, `${c.name} (${'★'.repeat(c.stars)})`);
      el('small', '', card, c.summary);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${c.cash} · Hack Lv.${c.hackLevel}`);
      const btn = button('action danger', foot, hackLv >= c.hackLevel ? 'Launch' : `Lv.${c.hackLevel}`, () => {
        if (jobs.startCaper(c.id)) win.close();
      });
      btn.disabled = hackLv < c.hackLevel;
    }
  }

  const focusText = (focus) => `Focus Pool: ${focus.points} / ${focus.max} (Focus Lv.${skills.level('focus')})`;

  function renderCombatAndHacks() {
    const focus = jobs.getFocusState();
    const focusLv = skills.level('focus');
    const hackLv = skills.level('hacking');
    const charges = inventory.countOf('hack_charge');

    const focusBar = el('div', 'city-banner', content);
    const fInfo = el('div', '', focusBar);
    focusLine = el('strong', '', fInfo, focusText(focus));
    el('small', '', fInfo, 'Toggle temporary Focus buffs drained over time. Recharge at Coffee House or here.');
    button('action primary', focusBar, 'Recharge Focus', () => { jobs.rechargeFocus(999, 'Focus recharged!'); render(); });

    el('h3', 'city-sec', content, 'Focus Buffs (Drains Focus Over Time)');
    const buffGrid = el('div', 'city-grid', content);
    for (const b of FOCUS_BUFFS) {
      const on = focus.buffs.includes(b.id);
      const card = el('div', `city-card${on ? ' active-buff' : ''}`, buffGrid);
      el('strong', '', card, `${b.name}${on ? ' · ON' : ''}`);
      el('small', '', card, `${b.desc} (Lv.${b.level} · -${b.drainPerSec}/s)`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, on ? 'Active' : `Focus Lv.${b.level}`);
      const btn = button(on ? 'action danger' : 'action primary', foot, on ? 'Turn Off' : 'Activate', () => {
        jobs.toggleFocusBuff(b.id);
        render();
      });
      btn.disabled = !on && (focusLv < b.level || focus.points < 2);
    }

    el('h3', 'city-sec', content, `City Hacks (Hacking Lv.${hackLv} · ${charges} Hack Charges)`);
    const hackGrid = el('div', 'city-grid', content);
    for (const h of HACK_SPELLS) {
      const card = el('div', 'city-card', hackGrid);
      el('strong', '', card, h.name);
      el('small', '', card, `${h.desc} (+${h.xp} XP)`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `${h.charges} Charge${h.charges > 1 ? 's' : ''} · Lv.${h.level}`);
      const wait = jobs.hackCooldown(h.id);
      const btn = button('action primary', foot, wait ? 'Cooling off' : 'Execute', () => { jobs.castHack(h.id); render(); });
      btn.disabled = wait > 0 || hackLv < h.level || charges < h.charges;
    }

    el('h3', 'city-sec', content, 'Gym & Range Drills (Attack, Strength, Defence, Marksmanship)');
    const drillGrid = el('div', 'city-grid', content);
    for (const d of COMBAT_DRILLS) {
      const card = el('div', 'city-card', drillGrid);
      el('strong', '', card, d.name);
      el('small', '', card, d.desc);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `+${d.xp} ${SKILL_BY_ID[d.skill].name}`);
      const btn = button('action primary', foot, jobs.resting ? 'Resting' : 'Train', () => { jobs.runCombatDrill(d.id); render(); });
      btn.disabled = jobs.resting;
    }
  }

  function renderArtisan() {
    const sections = [
      ['Street Cooking', 'cooking', COOK_RECIPES, (r) => jobs.cook(r.id), 'Cook', 'Food'],
      ['Foundry Smithing', 'smithing', SMITH_RECIPES, (r) => jobs.smith(r.id), 'Smelt / Forge', 'Metal'],
      ['Chemistry Lab (Makes Hack Charges)', 'chemistry', CHEMISTRY_RECIPES, (r) => jobs.synthesize(r.id), 'Synthesize', 'Lab'],
      ['Workshop Crafting', 'crafting', CRAFT_RECIPES, (r) => jobs.craft(r.id), 'Craft', 'Gear'],
    ];

    for (const [title, skillId, recipes, runner, verb, tag] of sections) {
      const lv = skills.level(skillId);
      el('h3', 'city-sec', content, `${title} (Lv.${lv})`);
      const grid = el('div', 'city-grid', content);
      for (const r of recipes) {
        const card = el('div', 'city-card', grid);
        el('strong', '', card, r.name);
        const reqs = r.inputs.map((inp) => `${ITEMS[inp.id]?.name ?? inp.id} ${inventory.countOf(inp.id)}/${inp.count}`).join(', ');
        el('small', '', card, `${reqs} · Lv.${r.level} (+${r.xp} XP)`);
        const can = lv >= r.level && r.inputs.every((inp) => inventory.countOf(inp.id) >= inp.count);
        const foot = el('div', 'card-foot', card);
        el('span', 'price', foot, tag);
        const btn = button('action primary', foot, verb, () => { runner(r); render(); });
        btn.disabled = !can;
      }
    }

    const fireLv = skills.level('firemaking');
    el('h3', 'city-sec', content, `Street Firemaking (Lv.${fireLv})`);
    const fireGrid = el('div', 'city-grid', content);
    for (const f of FIREMAKING_RECIPES) {
      const have = inventory.countOf(f.input);
      const card = el('div', 'city-card', fireGrid);
      el('strong', '', card, f.name);
      el('small', '', card, `${ITEMS[f.input]?.name ?? f.input} ${have}/1 · Lv.${f.level} (+${f.xp} XP)`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `+$${f.cash}`);
      const btn = button('action primary', foot, 'Light', () => { jobs.lightFire(f.id); render(); });
      btn.disabled = fireLv < f.level || have < 1;
    }
  }

  function renderMembers() {
    const isMem = Boolean(membership?.isMember);
    const st = membership?.getState?.();
    const banner = el('div', `city-banner${isMem ? '' : ' warn'}`, content);
    const info = el('div', '', banner);
    el('strong', '', info, isMem
      ? 'Scaper Membership Active ★'
      : st?.status === 'coming_soon'
        ? 'Members Skills Locked — Coin Coming Soon'
        : 'Members Skills Locked — Connect Solana Wallet');
    el('small', '', info, isMem
      ? 'All 9 Members skills, rooftop Parkour, Harbor Boating, and Bounty Board are unlocked.'
      : 'Free players have full access to the first 15 skills. Unlock the 9 Members skills via read-only Solana wallet check.');
    button('action primary', banner, isMem ? 'Wallet Status' : 'Open Members Screen', () => {
      win.close();
      onOpenMembers?.('Members Activities');
    });

    el('h3', 'city-sec', content, '9 Members-Only City Activities');
    const grid = el('div', 'city-grid', content);
    for (const a of MEMBERS_ACTIVITIES) {
      const card = el('div', `city-card${isMem ? ' owned' : ' locked-member'}`, grid);
      el('strong', '', card, `${a.name} ★`);
      el('small', '', card, `${a.summary} (${a.spot.label})`);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${a.cash} · +${a.xp} XP`);
      const btn = button(isMem ? 'action primary' : 'action', foot, isMem ? 'Start' : 'Locked ★', () => {
        if (jobs.startMemberActivity(a.id)) win.close();
        else win.close();
      });
      btn.dataset.memberActivity = a.id;
    }
  }

  function renderMart() {
    el('h3', 'city-sec', content, 'Buy Supplies, Hack Charges & Boosts');
    const buyGrid = el('div', 'city-grid', content);
    for (const id of MART_STOCK) {
      const item = ITEMS[id];
      if (!item) continue;
      const price = ITEM_PRICES[id]?.buy ?? 20;
      const card = el('div', 'city-card', buyGrid);
      el('strong', '', card, item.name);
      el('small', '', card, item.examine);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${price}`);
      const btn = button('action primary', foot, 'Buy 1', () => {
        if (!item.stackable && inventory.isFull()) { onNotify?.('Your bag is full!', 'warn'); return; }
        if (!economy.spendCash(price)) { onNotify?.(`Need $${price}.`, 'warn'); return; }
        inventory.add(id, 1);
        audio?.play('cash');
        onNotify?.(`Bought ${item.name} (-$${price}).`, 'good');
        render();
      });
      btn.disabled = economy.cash < price || (!item.stackable && inventory.isFull());
    }

    el('h3', 'city-sec', content, 'Sell From Bag (+Crafting XP)');
    const counts = new Map();
    for (const slot of inventory.slots) {
      if (!slot) continue;
      counts.set(slot.id, (counts.get(slot.id) ?? 0) + (slot.qty ?? 1));
    }
    if (!counts.size) {
      el('p', 'note', content, 'Your bag is empty. Gather logs, fish, ore, or craft items to sell for cash!');
      return;
    }
    const sellGrid = el('div', 'city-grid', content);
    for (const [id, qty] of counts.entries()) {
      const item = ITEMS[id];
      const unit = ITEM_PRICES[id]?.sell ?? 0;
      if (!item || unit <= 0) continue;
      const card = el('div', 'city-card', sellGrid);
      el('strong', '', card, `${item.name} ×${qty}`);
      el('small', '', card, `$${unit} each · All: $${unit * qty}`);
      const foot = el('div', 'card-foot', card);
      button('action', foot, `Sell 1 ($${unit})`, () => {
        if (inventory.take(id, 1) > 0) {
          economy.addCash(unit);
          onXp?.('crafting', Math.max(4, Math.round(unit / 5)));
          audio?.play('cash');
          render();
        }
      });
      if (qty > 1) {
        button('action primary', foot, `Sell All ($${unit * qty})`, () => {
          const sold = inventory.take(id, qty);
          if (sold > 0) {
            economy.addCash(sold * unit);
            onXp?.('crafting', Math.max(6, Math.round((sold * unit) / 5)));
            audio?.play('cash');
            onNotify?.(`Sold ${sold}× ${item.name} for $${sold * unit}!`, 'good');
            render();
          }
        });
      }
    }
  }

  function renderMotors() {
    el('h3', 'city-sec', content, 'Motorway Motors — Buy, Paint & Summon');
    const grid = el('div', 'city-grid', content);
    for (const v of VEHICLE_CATALOG) {
      const owned = economy.ownsVehicle(v.id);
      const isSelected = economy.activeVehicle === v.id;
      const curColor = economy.getVehicleColor(v.id) ?? v.color;
      const card = el('div', `city-card${owned ? ' owned' : ''}`, grid);
      el('strong', '', card, `${v.name}${isSelected ? ' ★' : ''}`);
      el('small', '', card, `${v.role} Top ${Math.round(v.maxSpeed * 7.2)} km/h.`);

      if (owned) {
        const swRow = el('div', 'swatches-sm', card);
        for (const sw of PAINT_SWATCHES) {
          const b = button('sw-dot', swRow, '', () => {
            economy.paintVehicle(v.id, sw.hex);
            vehicles.repaintOwned(v.id, sw.hex);
            audio?.play('click');
            render();
          });
          b.style.background = sw.css;
          b.title = sw.name;
          if (curColor === sw.hex) b.classList.add('active');
        }
      }

      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, owned ? 'Owned' : `$${fmt.format(v.price)}`);
      if (owned) {
        button('action primary', foot, 'Summon Here', () => {
          economy.selectVehicle(v.id);
          const car = vehicles.summonOwned(v.id, economy.getVehicleColor(v.id) ?? v.color);
          audio?.play('success');
          onNotify?.(`Summoned your ${car.name} nearby! Press E to drive.`, 'good');
          win.close();
        });
      } else {
        const buyBtn = button('action primary', foot, 'Buy', () => {
          const res = economy.buyVehicle(v.id, v.price, v.color);
          if (!res.ok) { onNotify?.(res.reason, 'warn'); return; }
          vehicles.summonOwned(v.id, v.color);
          onXp?.('focus', 45);
          audio?.play('level');
          onNotify?.(`Purchased ${v.name}! Summoned nearby.`, 'good');
          render();
        });
        buyBtn.disabled = economy.cash < v.price;
      }
    }
  }

  function renderThreads() {
    el('h3', 'city-sec', content, 'Threads & Fits — Westside Streetwear');
    const grid = el('div', 'city-grid', content);
    for (const o of OUTFITS) {
      const owned = economy.ownsOutfit(o.id);
      const equipped = economy.equippedOutfit === o.id;
      const card = el('div', `city-card${owned ? ' owned' : ''}`, grid);
      const head = el('div', 'fit-head', card);
      const chip = el('span', 'fit-chip', head);
      chip.style.background = `linear-gradient(135deg, ${o.shirt} 50%, ${o.pants} 50%)`;
      el('strong', '', head, o.name);
      el('small', '', card, o.desc);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, equipped ? 'Equipped' : owned ? 'Owned' : `$${o.price}`);
      if (owned) {
        const btn = button('action primary', foot, equipped ? 'Wearing' : 'Wear', () => {
          economy.equipOutfit(o.id);
          onApplyOutfit?.(o);
          audio?.play('click');
          render();
        });
        btn.disabled = equipped;
      } else {
        const btn = button('action primary', foot, 'Buy & Wear', () => {
          const res = economy.buyOutfit(o);
          if (!res.ok) { onNotify?.(res.reason, 'warn'); return; }
          onApplyOutfit?.(o);
          audio?.play('cash');
          onNotify?.(`Rocking ${o.name}!`, 'good');
          render();
        });
        btn.disabled = economy.cash < o.price;
      }
    }
  }

  function render() {
    if (!win.isOpen) return;
    cashBadge.textContent = `$${fmt.format(economy.cash)}`;
    for (const [id, b] of tabButtons.entries()) b.setAttribute('aria-pressed', String(id === activeTab));
    // Rebuilding must not lose the reader's place or the keyboard's.
    const scroll = shownTab === activeTab ? content.scrollTop : 0;
    const buttons = [...content.querySelectorAll('button')];
    const focused = shownTab === activeTab ? buttons.indexOf(document.activeElement) : -1;
    shownTab = activeTab;
    focusLine = null;
    content.innerHTML = '';
    if (activeTab === 'jobs') renderJobs();
    else if (activeTab === 'combat') renderCombatAndHacks();
    else if (activeTab === 'craft') renderArtisan();
    else if (activeTab === 'members') renderMembers();
    else if (activeTab === 'mart') renderMart();
    else if (activeTab === 'motors') renderMotors();
    else if (activeTab === 'threads') renderThreads();
    content.scrollTop = scroll;
    if (focused >= 0) content.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
  }

  // One purchase changes cash, bag and XP; that is one repaint, not three.
  let queued = false;
  function renderSoon() {
    if (queued || !win.isOpen) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      render();
    });
  }
  economy.onChange(renderSoon);
  inventory.onChange(renderSoon);
  skills.onChange(renderSoon);
  membership?.onChange?.(renderSoon);

  // A draining buff changes the readout every second. Only that line is touched,
  // so the button under a finger is never swapped out mid-press.
  let focusKey = '';
  function refresh() {
    if (!win.isOpen) return;
    const focus = jobs.getFocusState();
    const waits = HACK_SPELLS.map((h) => (jobs.hackCooldown(h.id) > 0 ? 1 : 0)).join('');
    const key = `${focus.buffs.join()}|${focus.max}|${jobs.resting}|${waits}|${focus.points < 2}`;
    if (focusLine) focusLine.textContent = focusText(focus);
    if (key === focusKey) return;
    focusKey = key;
    renderSoon();
  }

  function open(tab) {
    if (tab && tabButtons.has(tab)) activeTab = tab;
    win.open();
    render();
  }

  return {
    open,
    close: win.close,
    refresh,
    get isOpen() { return win.isOpen; },
    get tab() { return activeTab; },
  };
}
