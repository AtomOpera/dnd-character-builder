import { CLASSES, attackCantripsFor, cantripKey } from './data.js';

// Keep the original table choices and a small set of utility alternatives.
const EXTRA_CANTRIPS = {
  bard: ['Light', 'Prestidigitation', 'Blade Ward', 'Message'],
  cleric: ['Light', 'Mending'],
  sorcerer: ['Mage Hand', 'Mending', 'Message', 'Minor Illusion'],
  warlock: ['Prestidigitation'],
  wizard: ['Light', 'Prestidigitation', 'Blade Ward', 'Friends', 'Shape Water'],
};

export function cantripsFor(character) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  if (!characterClass?.cantrips) return [];
  const extra = character.classId === 'druid' && character.edition !== '5e'
    ? ['Message']
    : EXTRA_CANTRIPS[character.classId] ?? [];
  return [...new Set([...characterClass.cantrips, ...extra, ...attackCantripsFor(character).map(({ name }) => name)])];
}

export function hasExtraCantripSlot(character) {
  return extraCantripChoicesFor(character).length > 0;
}

export function extraCantripChoicesFor(character) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  if (characterClass?.extraCantripSlot === false) return [];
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
