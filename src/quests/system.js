// Quest state: 'new' (not started), 'active' or 'done', saved between visits.
// Progress is not stored; it is whatever the bag holds.
import { read, write } from '../storage.js';
import { log } from '../messages.js';
import { SKILLS } from '../skills.js';
import { ITEMS } from '../items.js';
import { QUESTS } from './data.js';

const KEY = 'scaper.quests';
const STATES = ['new', 'active', 'done'];

/**
 * `onXp(skill, xp)` and `onCash(amount)` pay the reward; they default to the
 * bare skill sheet, so the rules can be tested without the rest of the game.
 */
export function createQuests({ inventory, skills, onXp = skills.addXp, onCash = () => {} }) {
  const saved = read(KEY);
  const playable = QUESTS.filter((q) => !q.locked);
  const states = Object.fromEntries(playable.map((q) => [q.id, STATES.includes(saved?.[q.id]) ? saved[q.id] : 'new']));
  const listeners = [];
  const announcers = [];
  const find = (id) => playable.find((q) => q.id === id);

  const changed = () => listeners.forEach((fn) => fn());
  inventory.onChange(changed);

  const status = (id) => states[id] ?? null;
  /** Items carried toward the objective, never more than it needs. */
  function progress(id) {
    const q = find(id);
    if (!q) return 0;
    return states[id] === 'done' ? q.need.qty : Math.min(q.need.qty, inventory.countOf(q.need.item));
  }
  const ready = (id) => states[id] === 'active' && progress(id) >= find(id).need.qty;

  function set(id, state) {
    states[id] = state;
    write(KEY, states);
    changed();
  }

  function start(id) {
    const q = find(id);
    if (!q || states[id] !== 'new') return false;
    set(id, 'active');
    log(`Quest started: ${q.name}.`, 'good');
    announcers.forEach((fn) => fn('Quest started', q.name, ''));
    return true;
  }

  /** Hand the items over and collect the reward. False if not ready. */
  function complete(id) {
    if (!ready(id)) return false;
    const q = find(id);
    const { item, qty } = q.need;
    const { skill, xp, cash } = q.reward;
    if (inventory.take(item, qty) < qty) return false;
    set(id, 'done');
    onCash(cash);
    onXp(skill, xp);
    const name = SKILLS.find((s) => s.id === skill).name;
    log(`You hand over ${qty} ${ITEMS[item].name}.`);
    log(`Quest complete: ${q.name}!`, 'good');
    log(`Reward: ${xp} ${name} XP and $${cash}.`, 'good');
    announcers.forEach((fn) => fn('Quest complete!', q.name, `+${xp} ${name} XP · +$${cash}`));
    return true;
  }

  return {
    list: QUESTS,
    status,
    progress,
    ready,
    start,
    complete,
    /** Back to the beginning (for tests). */
    reset() {
      for (const id in states) states[id] = 'new';
      write(KEY, states);
      changed();
    },
    onChange: (fn) => listeners.push(fn),
    /** `fn(title, questName, reward)` on a start or a completion. */
    onAnnounce: (fn) => announcers.push(fn),
  };
}
