// The gather loop: walk to a resource, work at it, collect items and XP.
import { ITEMS } from './inventory.js';
import { SKILLS } from './skills.js';

const SWING = 0.8; // matches the player's swing animation
const FULL = 'Your inventory is full. Drop something from your bag.';

export function createGathering({ player, grid, skills, inventory, ui, floatAt }) {
  let job = null; // { node, elapsed, swung }

  function stop() {
    job = null;
    player.setAction(null);
    ui.setStatus(null);
  }

  function begin(node) {
    if (node.depleted) return ui.log(node.def.wait);
    if (inventory.isFull()) return ui.log(FULL, 'warn');
    player.face(node.x, node.z);
    player.setAction(node.def.tool);
    job = { node, elapsed: 0, swung: 0 };
    ui.log(`You start ${node.def.verb.toLowerCase()} the ${node.def.name.toLowerCase()}.`);
  }

  /** Handle a tap on a resource. Returns false if there is no way to reach it. */
  function interact(node) {
    stop();
    const { path, reached } = grid.findPathAdjacent(player.position, node);
    if (!reached) {
      ui.log("You can't reach that.", 'warn');
      player.follow(path);
      return false;
    }
    player.follow(path, () => begin(node));
    return true;
  }

  /** Skill level shortens the time per item. */
  const duration = (skill) => Math.max(1.2, 2.4 - (skills.get(skill).level - 1) * 0.03);

  function collect(node) {
    const { def } = node;
    if (!inventory.add(def.item)) {
      ui.log(FULL, 'warn');
      return stop();
    }
    const levelUp = skills.addXp(def.skill, def.xp);
    const skillName = SKILLS.find((s) => s.id === def.skill).name;
    floatAt(node, `+${def.xp} ${skillName} XP`, '', def.skill);
    ui.log(`You get some ${ITEMS[def.item].name.toLowerCase()}.`);
    if (levelUp) {
      ui.log(`Level up! ${skillName} is now level ${levelUp}.`, 'good');
      floatAt(player.position, `${skillName} level ${levelUp}!`, 'level', def.skill);
    }
    if (node.take()) {
      ui.log(def.gone);
      stop();
    } else if (inventory.isFull()) {
      ui.log(FULL, 'warn');
      stop();
    }
  }

  function update(dt) {
    if (!job) return;
    const { node } = job;
    if (node.depleted || inventory.isFull()) return stop();
    job.elapsed += dt;
    const strikes = Math.floor((job.elapsed + 0.05) / SWING);
    if (strikes > job.swung) {
      job.swung = strikes;
      node.shake = 0.25;
    }
    const needed = duration(node.def.skill);
    ui.setStatus(`${node.def.verb}…`, Math.min(1, job.elapsed / needed), node.def.skill);
    if (job.elapsed >= needed) {
      job.elapsed = 0;
      job.swung = 0;
      player.setAction(node.def.tool); // keep swing and timer in step
      collect(node);
    }
  }

  return { interact, stop, update };
}
