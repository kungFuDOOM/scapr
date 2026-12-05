// The gather loop: walk to a node, work at it, and every tick roll for an item
// until the node runs out, the bag fills or the player does something else.
import { ITEMS } from '../items.js';
import { SKILLS } from '../skills.js';
import { log } from '../messages.js';
import { TICK, successChance } from './nodes.js';

const SWING = 0.8; // matches the player's swing animation
const REACH = 2.5; // a node farther than this on arrival has moved away
const GONE = 'There is nothing left to gather here right now.';
const FULL = 'Your bag is full.';

export function createGathering({ player, grid, skills, inventory, lifecycle, ui, floatAt }) {
  let job = null; // { node, elapsed, swung }

  const skillName = (id) => SKILLS.find((s) => s.id === id).name;
  const gate = (def) => `You need ${skillName(def.skill)} level ${def.level} to ${def.act}.`;
  const tooLow = (def) => skills.get(def.skill).level < def.level;

  function stop() {
    if (!job) return;
    job = null;
    player.setAction(null);
    ui.setStatus(null);
  }

  function bagFull() {
    stop();
    log(FULL, 'warn');
    ui.toast(FULL, 'warn');
  }

  function begin(node) {
    const { def } = node;
    if (node.depleted) return log(GONE);
    if (Math.hypot(node.x - player.position.x, node.z - player.position.z) > REACH) return;
    player.face(node.x, node.z);
    if (tooLow(def)) return log(gate(def), 'warn');
    if (!inventory.canAdd(def.item)) return bagFull();
    player.setAction(def.tool);
    job = { node, elapsed: 0, swung: 0, status: `${def.verb}…` };
    log(`${def.start} ${def.name.toLowerCase()}.`);
  }

  /**
   * Handle a tap on a node: walk up to it and start work. Returns false if there
   * is nothing to go there for.
   */
  function interact(node) {
    stop();
    const { def } = node;
    if (node.depleted) {
      player.follow([]);
      log(GONE);
      return false;
    }
    const { path, reached } = node.stand
      ? grid.findPath(player.position, node.stand)
      : grid.findPathAdjacent(player.position, node);
    if (!reached) {
      log("You can't reach that.", 'warn');
      player.follow(path);
      return false;
    }
    if (tooLow(def)) {
      log(gate(def), 'warn');
      player.follow(path, () => player.face(node.x, node.z));
    } else {
      player.follow(path, () => begin(node));
    }
    return true;
  }

  function succeed(node) {
    const { def } = node;
    if (!inventory.add(def.item)) return bagFull();
    const level = skills.addXp(def.skill, def.xp);
    const name = skillName(def.skill);
    floatAt(node, `+${def.xp} ${name} XP`, '', def.skill);
    log(def.message ?? `You get some ${ITEMS[def.item].name.toLowerCase()}.`);
    if (level) {
      log(`Level up! ${name} is now level ${level}.`, 'good');
      floatAt(player.position, `${name} level ${level}!`, 'level', def.skill);
    }
    if (Math.random() < def.deplete) {
      lifecycle.deplete(node);
      log(def.gone);
      stop();
    }
    if (!inventory.canAdd(def.item)) bagFull();
  }

  function update(dt) {
    if (!job) return;
    const { node } = job;
    const { def } = node;
    if (player.moving || node.depleted) return stop();
    if (!inventory.canAdd(def.item)) return bagFull();
    job.elapsed += dt;
    const strikes = Math.floor((job.elapsed + 0.05) / SWING);
    if (strikes > job.swung) {
      job.swung = strikes;
      node.shake?.();
    }
    ui.setStatus(job.status, Math.min(1, job.elapsed / TICK), def.skill);
    if (job.elapsed < TICK) return;
    job.elapsed -= TICK;
    job.swung = 0;
    if (Math.random() < successChance(def, skills.get(def.skill).level)) succeed(node);
  }

  return {
    interact,
    stop,
    update,
    get active() { return job?.node ?? null; },
  };
}
