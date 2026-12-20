import { CLASSES } from './data.js';

export function spellCountFor(characterClass, level) {
  const { spellCount = 0, level2SpellCount = spellCount } = characterClass;
  return level === 2 ? level2SpellCount : spellCount;
}

export function normaliseSpellSelections(source, characterClass, level) {
  const allowed = characterClass.spells ?? [];
  const count = spellCountFor(characterClass, level);
  const saved = Array.isArray(source.spellSelections)
    ? source.spellSelections
    : [...new Set(Array.isArray(source.spells) ? source.spells : [])]
      .filter(name => allowed.includes(name));
  const used = new Set();
  return Array.from({ length: count }, (_, index) => {
    const name = saved[index];
    if (!allowed.includes(name) || used.has(name)) return '';
    used.add(name);
    return name;
  });
}

export function spellChoicesFor(character, slot) {
  const characterClass = CLASSES.find(item => item.id === character.classId);
  const selections = character.spellSelections ?? character.spells ?? [];
  const used = new Set(selections.filter((_, index) => index !== slot));
  return (characterClass?.spells ?? []).filter(name => !used.has(name));
}
