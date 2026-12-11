// City Hub modal window: Hustles & Contracts, Corner Mart, Motorway Motors,
// Threads & Fits boutique, and Craft & Cook workbench.
import { button, el } from './dom.js';
import { createWindow } from './windows.js';
import { ITEM_PRICES, OUTFITS } from './economy.js';
import { ITEMS } from './items.js';
import { VEHICLE_CATALOG, PAINT_SWATCHES } from './vehicles/catalog.js';
import {
  DELIVERY_ROUTES, TAXI_FARES, ODD_JOBS, VENDING_SPOTS, CAPERS, COOK_RECIPES, CRAFT_RECIPES,
} from './jobs/data.js';

const TABS = [
  ['jobs', 'Hustles'],
  ['mart', 'Mart'],
  ['motors', 'Motors'],
  ['threads', 'Fits'],
  ['craft', 'Craft & Cook'],
];

const MART_STOCK = ['coffee_beans', 'spices', 'circuit_kit', 'energy_drink'];
const fmt = new Intl.NumberFormat('en-US');

export function createCityPanel(root, {
  economy, inventory, skills, vehicles, jobs, police, audio,
  onApplyOutfit, onXp, onNotify, onOpen, onClose,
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
      el('small', '', card, 'Attract pedestrians for $58+ & Trading/Cooking XP.');
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, '$58+');
      button('action', foot, 'Set Up', () => { jobs.startVending(idx); win.close(); });
    });
    for (const j of ODD_JOBS) {
      const card = el('div', 'city-card', oddGrid);
      el('strong', '', card, j.title);
      el('small', '', card, `${j.spot.label} · +${j.xp} ${j.skill} XP`);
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

  function renderMart() {
    el('h3', 'city-sec', content, 'Buy Supplies & Boosts');
    const buyGrid = el('div', 'city-grid', content);
    for (const id of MART_STOCK) {
      const item = ITEMS[id];
      const price = ITEM_PRICES[id]?.buy ?? 20;
      const card = el('div', 'city-card', buyGrid);
      el('strong', '', card, item.name);
      el('small', '', card, item.examine);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, `$${price}`);
      const btn = button('action primary', foot, 'Buy 1', () => {
        if (inventory.isFull()) { onNotify?.('Your bag is full!', 'warn'); return; }
        if (!economy.spendCash(price)) { onNotify?.(`Need $${price}.`, 'warn'); return; }
        inventory.add(id, 1);
        audio?.play('cash');
        onNotify?.(`Bought ${item.name} (-$${price}).`, 'good');
        render();
      });
      btn.disabled = economy.cash < price || inventory.isFull();
    }

    el('h3', 'city-sec', content, 'Sell From Bag (+Trading XP)');
    const counts = new Map();
    for (const slot of inventory.slots) {
      if (!slot) continue;
      counts.set(slot.id, (counts.get(slot.id) ?? 0) + (slot.qty ?? 1));
    }
    if (!counts.size) {
      el('p', 'note', content, 'Your bag is empty. Gather logs, fish, ore, or cook dishes to sell for cash!');
      return;
    }
    const sellGrid = el('div', 'city-grid', content);
    for (const [id, qty] of counts.entries()) {
      const item = ITEMS[id];
      const unit = ITEM_PRICES[id]?.sell ?? 10;
      if (!item || unit <= 0) continue;
      const card = el('div', 'city-card', sellGrid);
      el('strong', '', card, `${item.name} ×${qty}`);
      el('small', '', card, `$${unit} each · All: $${unit * qty}`);
      const foot = el('div', 'card-foot', card);
      button('action', foot, `Sell 1 ($${unit})`, () => {
        if (inventory.take(id, 1) > 0) {
          economy.addCash(unit);
          onXp?.('trading', Math.max(4, Math.round(unit / 5)));
          audio?.play('cash');
          render();
        }
      });
      if (qty > 1) {
        button('action primary', foot, `Sell All ($${unit * qty})`, () => {
          const sold = inventory.take(id, qty);
          if (sold > 0) {
            economy.addCash(sold * unit);
            onXp?.('trading', Math.max(6, Math.round((sold * unit) / 5)));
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
          onXp?.('driving', 45);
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

  function renderCraft() {
    const cookLv = skills.level('cooking');
    const craftLv = skills.level('crafting');

    el('h3', 'city-sec', content, `Street Cooking (Lv.${cookLv})`);
    const cookGrid = el('div', 'city-grid', content);
    for (const r of COOK_RECIPES) {
      const card = el('div', 'city-card', cookGrid);
      el('strong', '', card, r.name);
      const reqs = r.inputs.map((inp) => `${ITEMS[inp.id]?.name ?? inp.id} ${inventory.countOf(inp.id)}/${inp.count}`).join(', ');
      el('small', '', card, `${reqs} · Lv.${r.level} (+${r.xp} XP)`);
      const can = cookLv >= r.level && r.inputs.every((inp) => inventory.countOf(inp.id) >= inp.count);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, 'Eat for Speed');
      const btn = button('action primary', foot, 'Cook', () => { jobs.cook(r.id); render(); });
      btn.disabled = !can;
    }

    el('h3', 'city-sec', content, `Foundry Crafting (Lv.${craftLv})`);
    const craftGrid = el('div', 'city-grid', content);
    for (const r of CRAFT_RECIPES) {
      const card = el('div', 'city-card', craftGrid);
      el('strong', '', card, r.name);
      const reqs = r.inputs.map((inp) => `${ITEMS[inp.id]?.name ?? inp.id} ${inventory.countOf(inp.id)}/${inp.count}`).join(', ');
      el('small', '', card, `${reqs} · Lv.${r.level} (+${r.xp} XP)`);
      const can = craftLv >= r.level && r.inputs.every((inp) => inventory.countOf(inp.id) >= inp.count);
      const foot = el('div', 'card-foot', card);
      el('span', 'price', foot, r.output === 'signal_jammer' ? 'Clears Heat' : 'Gadget');
      const btn = button('action primary', foot, 'Craft', () => { jobs.craft(r.id); render(); });
      btn.disabled = !can;
    }
  }

  function render() {
    if (!win.isOpen) return;
    cashBadge.textContent = `$${fmt.format(economy.cash)}`;
    for (const [id, b] of tabButtons.entries()) b.setAttribute('aria-pressed', String(id === activeTab));
    content.innerHTML = '';
    if (activeTab === 'jobs') renderJobs();
    else if (activeTab === 'mart') renderMart();
    else if (activeTab === 'motors') renderMotors();
    else if (activeTab === 'threads') renderThreads();
    else if (activeTab === 'craft') renderCraft();
  }

  economy.onChange(render);
  inventory.onChange(render);
  skills.onChange(render);

  function open(tab) {
    if (tab && tabButtons.has(tab)) activeTab = tab;
    win.open();
    render();
  }

  return {
    open,
    close: win.close,
    get isOpen() { return win.isOpen; },
    get tab() { return activeTab; },
  };
}
