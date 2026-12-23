// Character appearance and player settings: defaults, validation and storage.
import { read, write } from './storage.js';

const CHARACTER_KEY = 'scaper.character.v1';
const SETTINGS_KEY = 'scaper.settings.v1';

export const NAME_MAX = 12;

export const GENDERS = [
  { id: 'guy', label: 'Guy' },
  { id: 'woman', label: 'Woman' },
];

const swatches = (list) => list.map(([hex, label]) => ({ hex, label }));

/** Colour choices, keyed by the appearance field they set. */
export const SWATCHES = {
  skin: swatches([
    ['#f6cbaa', 'Light peach'], ['#e8b796', 'Light'], ['#d49a74', 'Medium'],
    ['#b97a55', 'Tan'], ['#8a5636', 'Brown'], ['#5c3a24', 'Deep'],
  ]),
  hair: swatches([
    ['#17141a', 'Black'], ['#3a261c', 'Dark brown'], ['#6b4529', 'Brown'], ['#8c3b25', 'Auburn'],
    ['#d9ad5c', 'Blonde'], ['#e9e1cf', 'Platinum'], ['#c8602a', 'Ginger'], ['#3f78d8', 'Blue'],
  ]),
  shirt: swatches([
    ['#2c8f86', 'Teal'], ['#e07a5f', 'Coral'], ['#e9a23b', 'Amber'], ['#8a63c9', 'Violet'],
    ['#3d6fb6', 'Blue'], ['#b8404f', 'Crimson'], ['#e8e2da', 'White'], ['#2b2d3a', 'Charcoal'],
  ]),
  pants: swatches([
    ['#4b6a9b', 'Denim'], ['#2c3350', 'Navy'], ['#2a2a30', 'Black'],
    ['#a68d66', 'Khaki'], ['#5d6b46', 'Olive'], ['#8b8f9c', 'Grey'],
  ]),
};

/** Swatches that have been replaced, for characters saved with them. */
const RENAMED_SKIN = { '#f3cfb3': '#f6cbaa' };

export const DEFAULT_APPEARANCE = Object.freeze({
  gender: 'guy',
  skin: '#f6cbaa',
  hair: '#3a261c',
  shirt: '#2c8f86',
  pants: '#4b6a9b',
  name: 'Scaper',
});

const DEFAULT_SETTINGS = Object.freeze({ quality: 'high', sound: true, showFps: false });

/** Returns a message for a bad name, or '' if it is fine. */
export function nameError(name) {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a name.';
  if (trimmed.length > NAME_MAX) return `Use ${NAME_MAX} characters or fewer.`;
  if (!/^[A-Za-z0-9 _-]+$/.test(trimmed)) return 'Use letters, numbers, spaces, _ or - only.';
  return '';
}

const isHex = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function isAppearance(data) {
  return Boolean(data)
    && GENDERS.some((g) => g.id === data.gender)
    && Object.keys(SWATCHES).every((key) => isHex(data[key]))
    && typeof data.name === 'string' && !nameError(data.name);
}

/** The saved character, or null if there is none (or it is not valid). */
export function loadCharacter() {
  const data = read(CHARACTER_KEY);
  if (!isAppearance(data)) return null;
  return { ...data, skin: RENAMED_SKIN[data.skin.toLowerCase()] ?? data.skin };
}

export function saveCharacter(appearance) {
  write(CHARACTER_KEY, { ...appearance, name: appearance.name.trim() });
}

export function loadSettings() {
  const data = read(SETTINGS_KEY);
  return {
    quality: data?.quality === 'low' ? 'low' : DEFAULT_SETTINGS.quality,
    sound: typeof data?.sound === 'boolean' ? data.sound : DEFAULT_SETTINGS.sound,
    showFps: data?.showFps === true,
  };
}

export function saveSettings(settings) {
  write(SETTINGS_KEY, { ...settings });
}
