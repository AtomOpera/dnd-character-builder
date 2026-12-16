import { STYLES } from './data.js';
import { calculate, canShield, hasStyle } from './model.js';

const cleanName = name => name.trim().replace(/\s+/g, ' ');
const magicKey = name => cleanName(name).toLowerCase();

// Resolve overlaps by their meaning, so unrelated abilities (such as inspiration
// and proficiency dice) remain distinct even when their wording is similar.
export function summariseSheet(character, stats = calculate(character)) {
  const c = character;
  const traits = [];
  const equipment = [{
    id: 'attack',
    text: `${stats.weapon.name}${c.shield && canShield(c) ? ' · Shield' : ''}`,
  }];

  if (c.ancestry === 'elf') {
    traits.push({ id: 'ancestry', text: 'Keen senses.' });
  } else if (c.ancestry === 'other') {
    traits.push({ id: 'ancestry', text: 'Custom ancestry; agree traits with your DM.' });
  } else if (c.ancestry !== 'human') {
    traits.push({ id: 'ancestry', text: stats.ancestry.benefit });
  }

  if (stats.extraDice > 0) {
    const sources = [];
    if (c.ancestry === 'human') sources.push('Human +1');
    if (c.classId === 'rogue') sources.push('Rogue +3');
    traits.push({
      id: 'proficiency-dice',
      text: `+${stats.extraDice} extra proficiency ${stats.extraDice === 1 ? 'die' : 'dice'}`,
      ...(sources.length > 1 ? { detail: sources.join(' · ') } : {}),
    });
  }

  stats.features.forEach((feature, index) => {
    // The chosen style and selected spell carry the more useful version of
    // these rules elsewhere on the sheet.
    if (feature.sheetText === false || feature.spell) return;
    traits.push({ id: `class-${index}`, text: feature.sheetText ?? feature.text });
  });

  if (hasStyle(c)) {
    const style = STYLES.find(item => item.id === c.style);
    equipment.push({ id: 'style', text: `${style.name} fighting style` });
  }

  const magic = new Map();
  const addMagic = (name, kind) => {
    const text = cleanName(name);
    if (!text) return;
    const key = magicKey(text);
    const entry = magic.get(key) ?? { id: `magic-${key}`, text, kinds: new Set() };
    if (kind !== 'elf') entry.text = text;
    entry.kinds.add(kind);
    magic.set(key, entry);
  };
  stats.cantrips.forEach(name => addMagic(name, 'cantrip'));
  if (c.ancestry === 'elf') addMagic(c.elfCantrip, 'elf');
  c.spells.forEach(name => addMagic(name, 'spell'));
  c.initiateCantrips?.forEach(name => addMagic(name, 'initiate cantrip'));
  if (c.initiateSpell) addMagic(c.initiateSpell, 'initiate spell');
  if (c.mageArmor) addMagic('Mage Armor', 'active');

  // A damage cantrip already has a named attack entry and calculated stats.
  // Keep its ancestry source there if the elf chose the same cantrip.
  if (stats.weapon.spell) {
    const attack = magic.get(magicKey(stats.weapon.name));
    if (attack?.kinds.has('elf')) equipment[0].detail = 'Elf cantrip';
    magic.delete(magicKey(stats.weapon.name));
  }

  const spells = [...magic.values()].map(({ id, text, kinds }) => {
    const details = [];
    if (kinds.has('elf')) details.push('Elf cantrip');
    else if (kinds.has('cantrip')) details.push('Cantrip');
    if (kinds.has('initiate cantrip')) details.push('Magic Initiate cantrip');
    if (kinds.has('initiate spell')) details.push('Magic Initiate spell');
    const feature = stats.features.find(item => item.spell && magicKey(item.spell) === magicKey(text));
    if (feature) {
      const effect = typeof feature.spellEffect === 'string'
        ? feature.spellEffect
        : feature.spellEffect?.[c.edition];
      if (effect) details.push(effect);
    }
    if (kinds.has('active')) details.push('Active');
    return { id, text, ...(details.length ? { detail: details.join(' · ') } : {}) };
  });

  return [
    { id: 'traits', title: 'TRAITS & FEATURES', items: traits },
    { id: 'equipment', title: 'ATTACK & EQUIPMENT', items: equipment },
    { id: 'magic', title: 'MAGIC & SPELLS', items: spells },
  ].filter(section => section.items.length > 0);
}
