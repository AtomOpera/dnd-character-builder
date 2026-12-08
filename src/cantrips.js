import { CLASSES } from './data.js';

// Keep the original table choices and one small utility alternative.
const EXTRA_CANTRIP = {
  bard: 'Light',
  cleric: 'Light',
  warlock: 'Prestidigitation',
  wizard: 'Light',
};

export function cantripsFor(character) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  if (!characterClass?.cantrips) return [];
  const extra = character.classId === 'druid' && character.edition !== '5e'
    ? 'Message'
    : EXTRA_CANTRIP[character.classId];
  return [...characterClass.cantrips, ...(extra ? [extra] : [])];
}

const cantripKey = name => typeof name === 'string'
  ? name.trim().replace(/\s+/g, ' ').toLowerCase()
  : '';

export function cantripChoicesFor(character, slot) {
  const selected = character.cantrips ?? [];
  const current = cantripKey(selected[slot]);
  const used = new Set(selected.filter((_, index) => index !== slot).map(cantripKey));
  if (character.ancestry === 'elf') used.add(cantripKey(character.elfCantrip));
  return cantripsFor(character).filter(name => cantripKey(name) === current || !used.has(cantripKey(name)));
}

export function elfCantripsFor(character) {
  const used = new Set((character.cantrips ?? []).map(cantripKey));
  return cantripsFor({ ...character, classId: 'wizard' }).filter(name => !used.has(cantripKey(name)));
}

export function defaultCantripsFor(characterClass) {
  const defaults = characterClass.cantrips ?? [];
  return characterClass.chooseCantrip ? defaults.slice(0, 1) : [...defaults];
}
