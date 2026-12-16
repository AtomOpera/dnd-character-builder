import { CLASSES, WEAPONS } from './data.js';

// Keep the original table choices and a small set of utility alternatives.
const EXTRA_CANTRIPS = {
  bard: ['Light'],
  cleric: ['Light'],
  warlock: ['Prestidigitation'],
  wizard: ['Light', 'Prestidigitation'],
};

export function cantripsFor(character) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  if (!characterClass?.cantrips) return [];
  const extra = character.classId === 'druid' && character.edition !== '5e'
    ? ['Message']
    : EXTRA_CANTRIPS[character.classId] ?? [];
  return [...characterClass.cantrips, ...extra];
}

const cantripKey = name => typeof name === 'string'
  ? name.trim().replace(/\s+/g, ' ').toLowerCase()
  : '';

export function hasExtraCantripSlot(character) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  return Boolean(characterClass?.cantrips?.length && !WEAPONS[character.weapon]?.spell && extraCantripChoicesFor(character).length);
}

export function extraCantripChoicesFor(character) {
  const cantrips = cantripsFor(character);
  if (!cantrips.length) return [];
  const used = new Set((character.cantrips ?? []).map(cantripKey));
  if (character.ancestry === 'elf') used.add(cantripKey(character.elfCantrip));
  return cantrips.filter(name => !used.has(cantripKey(name)));
}

export function cantripChoicesFor(character, slot) {
  const selected = character.cantrips ?? [];
  const current = cantripKey(selected[slot]);
  const used = new Set(selected.filter((_, index) => index !== slot).map(cantripKey));
  if (character.ancestry === 'elf') used.add(cantripKey(character.elfCantrip));
  if (hasExtraCantripSlot(character)) used.add(cantripKey(character.extraCantrip));
  return cantripsFor(character).filter(name => cantripKey(name) === current || !used.has(cantripKey(name)));
}

export function elfCantripsFor(character) {
  const used = new Set((character.cantrips ?? []).map(cantripKey));
  if (hasExtraCantripSlot(character)) used.add(cantripKey(character.extraCantrip));
  return cantripsFor({ ...character, classId: 'wizard' }).filter(name => !used.has(cantripKey(name)));
}

export function defaultCantripsFor(characterClass) {
  const defaults = characterClass.cantrips ?? [];
  return characterClass.chooseCantrip ? defaults.slice(0, 1) : [...defaults];
}
