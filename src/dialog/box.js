// The talk box at the bottom of the screen: a name plate, a line of speech, and
// either "Click to continue" or some choices. It walks a tree from trees.js and
// closes on Escape, a tap outside it, or the player walking away.
import { button, el, icon } from '../dom.js';

const REACH = 3.6; // tiles: farther than this from the speaker and the talk is over

/**
 * `context` is handed to the tree's functions. `onOpen()` and `onClose()` frame a
 * conversation; the speaker is held still for as long as it lasts.
 */
export function createDialog(root, { player, npcs, context, onOpen }) {
  const box = el('section', 'dialog-box glass', root);
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Conversation');
  const head = el('div', 'dialog-head', box);
  const portrait = el('span', 'portrait', head);
  icon('person', portrait);
  const name = el('strong', '', head);
  const dismiss = button('close', head, '', () => close());
  dismiss.setAttribute('aria-label', 'End conversation');
  icon('close', dismiss);
  const body = el('div', 'dialog-body', box);
  const text = el('p', '', body);
  text.setAttribute('aria-live', 'polite');
  const replies = el('div', 'replies', body);

  let talk = null; // { npc, tree, id, node, choices }

  function close() {
    if (!talk) return false;
    const { npc } = talk;
    talk = null;
    box.hidden = true;
    root.classList.remove('dialog-open');
    npcs.setTalking(npc, false);
    return true;
  }

  const resolve = (value) => (typeof value === 'function' ? value(context) : value);

  /** Show node `id` ('start' is the tree's opening); with no such node the talk ends. */
  function go(target) {
    const id = target === 'start' ? resolve(talk.tree.start) : target;
    const node = talk.tree.nodes[id];
    if (!node) return void close();
    talk.id = id;
    talk.node = node;
    talk.choices = (node.choices ?? []).filter((c) => !c.when || c.when(context));
    text.textContent = resolve(node.text);
    replies.replaceChildren();
    if (!talk.choices.length) button('reply continue', replies, 'Click to continue', advance);
    else talk.choices.forEach((c, k) => button('reply', replies, resolve(c.label), () => choose(k)));
    body.scrollTop = 0;
  }

  /** Past a node without choices. */
  function advance() {
    if (!talk || talk.choices.length) return false;
    if (talk.node.next) go(talk.node.next);
    else close();
    return true;
  }

  function choose(index) {
    const choice = talk?.choices[index];
    if (!choice) return false;
    if (!choice.to) {
      close();
      choice.run?.(context);
    } else if (choice.run?.(context) === false) {
      go(talk.id);
    } else {
      go(choice.to);
    }
    return true;
  }

  function open(npc, tree) {
    close();
    onOpen();
    talk = { npc, tree };
    npcs.setTalking(npc, true);
    name.textContent = npc.name;
    portrait.style.background = npc.def.badge;
    box.hidden = false;
    root.classList.add('dialog-open');
    go('start');
  }

  // Anywhere on the box moves a plain line along.
  box.addEventListener('click', (e) => {
    if (!e.target.closest('button')) advance();
  });
  // Presses elsewhere in the HUD end the talk; the canvas is left to input.js,
  // so that dragging the camera does not.
  window.addEventListener('pointerdown', (e) => {
    if (talk && !box.contains(e.target) && e.target.tagName !== 'CANVAS') close();
  }, true);
  window.addEventListener('keydown', (e) => {
    if (!talk) return;
    if (e.key === 'Escape') close();
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') advance();
    else if (/^[1-9]$/.test(e.key)) choose(Number(e.key) - 1);
    else return;
    e.preventDefault();
  });

  return {
    open,
    close,
    advance,
    choose,
    /** Call every frame: walking off ends the talk. */
    update() {
      if (!talk) return;
      const { position } = talk.npc;
      if (player.moving || Math.hypot(position.x - player.position.x, position.z - player.position.z) > REACH) close();
    },
    get isOpen() { return Boolean(talk); },
    /** A snapshot for tests. */
    get state() {
      if (!talk) return { open: false, choices: [] };
      const { left, top, width, height } = box.getBoundingClientRect();
      return {
        open: true,
        npc: talk.npc.id,
        name: talk.npc.name,
        node: talk.id,
        text: text.textContent,
        choices: talk.choices.map((c) => resolve(c.label)),
        canContinue: !talk.choices.length,
        rect: { x: left, y: top, width, height },
      };
    },
  };
}
