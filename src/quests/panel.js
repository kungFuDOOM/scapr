// The quest list in the Quests panel. Tapping an entry opens its description.
import { button, el, icon } from '../dom.js';
import { ITEMS } from '../items.js';

const LABELS = { new: 'Not started', active: 'In progress', done: 'Complete', locked: 'Coming soon' };

/** `panel` is { body, extra } from ui.js. */
export function createQuestList(panel, quests) {
  let open = null; // id of the expanded quest
  const rows = quests.list.map((q) => {
    const item = el('div', 'quest', panel.body);
    item.dataset.quest = q.id;
    const head = button('quest-head', item, '', () => {
      open = open === q.id ? null : q.id;
      render();
    });
    if (q.locked) icon('lock', head, 'lock');
    else el('i', 'dot', head);
    el('span', 'name', head, q.name);
    const tag = el('small', 'tag', head);
    const detail = el('div', 'quest-detail', item);
    el('p', '', detail, q.summary);
    const objective = el('p', 'objective', detail);
    const progress = el('p', 'progress', detail);
    const bar = el('i', '', el('div', 'bar', detail));
    return { q, item, head, tag, detail, objective, progress, bar };
  });

  function render() {
    let done = 0;
    for (const { q, item, head, tag, detail, objective, progress, bar } of rows) {
      const state = q.locked ? 'locked' : quests.status(q.id);
      if (state === 'done') done++;
      item.dataset.state = state;
      tag.textContent = LABELS[state];
      detail.hidden = open !== q.id;
      head.setAttribute('aria-expanded', String(open === q.id));
      if (q.locked) {
        objective.textContent = 'Not playable yet.';
        progress.hidden = bar.parentElement.hidden = true;
        continue;
      }
      const { item: id, qty } = q.need;
      const have = quests.progress(q.id);
      objective.textContent = q.objectives[quests.ready(q.id) ? 'ready' : state];
      progress.hidden = bar.parentElement.hidden = state === 'new';
      progress.textContent = state === 'done' ? `${ITEMS[id].name} delivered ${qty}/${qty}` : `${ITEMS[id].name} ${have}/${qty}`;
      bar.style.width = `${(have / qty) * 100}%`;
    }
    panel.extra.textContent = `${done}/${rows.filter((r) => !r.q.locked).length} done`;
  }
  render();
  quests.onChange(render);

  return {
    /** Expand a quest by id (null closes), for tests. */
    expand(id) {
      open = id;
      render();
    },
  };
}
