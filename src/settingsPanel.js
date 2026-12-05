// The Settings dock panel: draw distance, a note on graphics quality, the FPS
// counter switch and the save reset.
import { button, el } from './dom.js';
import { DRAW_DISTANCES, getDrawDistance, onDrawDistance, setDrawDistance } from './settings.js';

const LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

/**
 * `panel` is the dock panel's { body }. `getShowFps()` / `setShowFps(bool)` keep
 * the counter's switch, `qualityNote()` describes the current graphics setup and
 * `onReset()` erases the save.
 */
export function createSettingsPanel(panel, { getShowFps, setShowFps, qualityNote, onReset }) {
  const { body } = panel;

  const distanceRow = el('div', 'setting', body);
  el('span', '', distanceRow, 'Draw distance');
  const group = el('div', 'segmented', distanceRow);
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Draw distance');
  const levels = Object.keys(DRAW_DISTANCES).map((level) => {
    const b = button('', group, LABELS[level], () => setDrawDistance(level));
    b.dataset.testid = `draw-${level}`;
    return [level, b];
  });

  const quality = el('div', 'setting quality-note', body);
  el('span', '', quality, 'Quality');
  const note = el('small', '', quality);

  const fpsRow = el('div', 'setting', body);
  el('span', '', fpsRow, 'Show FPS');
  const fps = button('switch', fpsRow, '', () => {
    setShowFps(!getShowFps());
    render();
  });
  fps.setAttribute('role', 'switch');
  fps.setAttribute('aria-label', 'Show FPS');
  fps.dataset.testid = 'show-fps';

  const resetRow = el('div', 'setting', body);
  const question = el('span', '', resetRow);
  const choices = el('div', 'reset-actions', resetRow);
  const ask = button('action danger', choices, 'Reset save', () => confirm(true));
  ask.dataset.testid = 'reset-save';
  const cancel = button('action', choices, 'Cancel', () => confirm(false));
  cancel.dataset.testid = 'reset-cancel';
  const erase = button('action danger', choices, 'Erase', onReset);
  erase.dataset.testid = 'reset-confirm';

  /** The reset takes two presses, with the consequences spelt out in between. */
  function confirm(asking) {
    question.textContent = asking ? 'Erase your character, skills, bag, bank and quests?' : 'Saved progress';
    ask.hidden = asking;
    cancel.hidden = erase.hidden = !asking;
  }

  function render() {
    const chosen = getDrawDistance();
    for (const [level, b] of levels) b.setAttribute('aria-pressed', String(level === chosen));
    note.textContent = qualityNote();
    fps.setAttribute('aria-checked', String(getShowFps()));
  }

  confirm(false);
  render();
  onDrawDistance(render);

  return {
    render,
    /** Put away a pending confirmation. */
    disarm: () => confirm(false),
  };
}
