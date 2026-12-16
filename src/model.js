import { ABILITIES, ANCESTRIES, CLASSES, INITIATE_CLASSES, ORIGIN_FEATS, STYLES, WEAPONS, weaponsFor } from './data.js';
import { cantripsFor, defaultCantripsFor, extraCantripChoicesFor, hasExtraCantripSlot } from './cantrips.js';
import { normaliseSpellSelections } from './spells.js';

export const STORAGE_KEY = 'character-forge-v1';
export const DEFAULT_CHARACTER = {
  originFeat: '',
  name: '', level: 1, edition: '5.5e', ancestry: 'human', otherAncestry: '', elfCantrip: '', classId: 'fighter',
  abilities: { str: 2, dex: 2, con: 1, int: 0, wis: 1, cha: 0 },
  weapon: 'longsword', shield: true, style: 'dueling', mageArmor: false,
  spells: [], spellChecks: [], cantrip: 'Mage Hand', extraCantrip: '', notes: '',
};

export const signed = value => value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
export const diceWithBonus = (dice, bonus) => bonus === 0 ? dice : `${dice} ${signed(bonus)}`;
export const hasStyle = c => c.classId === 'fighter' || (['paladin', 'ranger'].includes(c.classId) && c.level >= 2);
export const canShield = c => ['barbarian', 'fighter', 'paladin', 'ranger', 'cleric', 'druid'].includes(c.classId) && !WEAPONS[c.weapon].twoHanded;

export function initiateLists(character) {
  const classId = INITIATE_CLASSES.get(character.originFeat);
  if (!classId) return null;
  return {
    cantrips: cantripsFor({ classId, edition: character.edition }),
    spells: CLASSES.find(item => item.id === classId).spells,
  };
}

export function normaliseCharacter(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const c = { ...DEFAULT_CHARACTER, ...source, abilities: { ...DEFAULT_CHARACTER.abilities } };
  for (const field of ['name', 'otherAncestry', 'elfCantrip', 'notes']) c[field] = typeof source[field] === 'string' ? source[field].slice(0, field === 'notes' ? 4000 : 120) : DEFAULT_CHARACTER[field];
  for (const a of ABILITIES) {
    const value = source.abilities?.[a.id];
    c.abilities[a.id] = typeof value === 'number' && Number.isInteger(value) ? Math.min(3, Math.max(-9, value)) : DEFAULT_CHARACTER.abilities[a.id];
  }
  c.level = Number(source.level) === 2 ? 2 : 1;
  c.edition = source.edition === '5e' ? '5e' : '5.5e';
  if (!CLASSES.some(item => item.id === c.classId)) c.classId = DEFAULT_CHARACTER.classId;
  if (!ANCESTRIES.some(item => item.id === c.ancestry)) c.ancestry = DEFAULT_CHARACTER.ancestry;
  if (!STYLES.some(item => item.id === c.style)) c.style = DEFAULT_CHARACTER.style;
  if (!ORIGIN_FEATS.includes(c.originFeat)) c.originFeat = '';
  const currentClass = CLASSES.find(item => item.id === c.classId);
  const allowed = weaponsFor(c);
  if (!allowed.includes(c.weapon)) c.weapon = allowed.includes('truestrike') ? 'truestrike' : allowed[0];
  c.shield = Boolean(c.shield) && canShield(c);
  c.mageArmor = Boolean(c.mageArmor) && c.classId === 'wizard';
  c.spellSelections = normaliseSpellSelections(source, currentClass);
  c.spells = c.spellSelections.filter(Boolean);
  const savedSpellChecks = Array.isArray(source.spellChecks) ? source.spellChecks : [];
  c.spellChecks = Array.from(
    { length: currentClass.spellCounterCount ?? 0 },
    (_, index) => savedSpellChecks[index] === true,
  );
  const defaults = defaultCantripsFor(currentClass);
  const allowedCantrips = cantripsFor(c);
  const savedCantrips = Array.isArray(source.cantrips)
    ? source.cantrips
    : currentClass.chooseCantrip ? [source.cantrip] : defaults;
  c.cantrips = [];
  for (const name of [...savedCantrips, ...defaults, ...allowedCantrips]) {
    if (c.cantrips.length >= defaults.length) break;
    if (typeof name === 'string' && allowedCantrips.includes(name) && !c.cantrips.includes(name)) {
      c.cantrips.push(name);
    }
  }
  c.extraCantrip = typeof source.extraCantrip === 'string' && extraCantripChoicesFor(c).includes(source.extraCantrip)
    ? source.extraCantrip
    : '';
  // Keep the original field for older exports and single-cantrip saved characters.
  c.cantrip = c.cantrips[0] || '';
  const lists = initiateLists(c);
  const picks = Array.isArray(source.initiateCantrips) ? source.initiateCantrips : [];
  c.initiateCantrips = lists ? [0, 1].map(index => {
    const name = picks[index];
    return lists.cantrips.includes(name) && picks.indexOf(name) === index ? name : '';
  }) : [];
  c.initiateSpell = lists?.spells.includes(source.initiateSpell) ? source.initiateSpell : '';
  return c;
}

export function calculate(c) {
  const characterClass = CLASSES.find(item => item.id === c.classId);
  const ancestry = ANCESTRIES.find(item => item.id === c.ancestry);
  const weapon = WEAPONS[c.weapon];
  const a = c.abilities;
  const total = Object.values(a).reduce((sum, value) => sum + value, 0);
  const averageHp = characterClass.hp / 2 + 1;
  const hp = Math.max(c.level, characterClass.hp + a.con * c.level + averageHp * (c.level - 1) + (c.ancestry === 'dwarf' ? c.level : 0));
  let ac;
  if (characterClass.armor === 'barbarian') ac = 10 + a.con + a.dex;
  if (characterClass.armor === 'medium') ac = 13 + Math.min(2, a.dex);
  if (characterClass.armor === 'light') ac = 12 + a.dex;
  if (characterClass.armor === 'wizard') ac = (c.mageArmor ? 13 : 10) + a.dex;
  ac += (c.shield && canShield(c) ? 2 : 0) + (hasStyle(c) && c.style === 'defense' ? 1 : 0);
  const ability = weapon.ability === 'casting' ? characterClass.casting : weapon.ability;
  const attack = 2 + a[ability] + (hasStyle(c) && c.style === 'archery' && weapon.ranged ? 2 : 0);
  let damageBonus = weapon.save || ['firebolt', 'eldritchblast'].includes(weapon.id) ? 0 : a[ability];
  if (weapon.id === 'eldritchblast' && c.level >= 2) damageBonus = a.cha;
  if (hasStyle(c) && c.style === 'dueling' && !weapon.twoHanded && !weapon.spell) damageBonus += 2;
  const damage = `${diceWithBonus(weapon.dice, damageBonus)}${c.classId === 'rogue' ? ' + 1d6' : ''}`;
  const missing = [];
  if (!c.name.trim()) missing.push('Add a character name');
  if (total !== 6) missing.push(`Assign ability bonuses totalling +6 (currently ${signed(total)})`);
  if (c.ancestry === 'other' && !c.otherAncestry.trim()) missing.push('Name your ancestry');
  if (c.ancestry === 'elf' && !c.elfCantrip.trim()) missing.push('Choose your extra elf cantrip');
  if (hasExtraCantripSlot(c) && !c.extraCantrip) missing.push('Choose your extra cantrip');
  if (characterClass.spellCount && c.spells.length !== characterClass.spellCount) missing.push(`Choose ${characterClass.spellCount - c.spells.length} more spell${characterClass.spellCount - c.spells.length === 1 ? '' : 's'}`);
  if (c.initiateCantrips?.includes('')) missing.push('Choose two Magic Initiate cantrips');
  if (c.initiateCantrips?.length && !c.initiateSpell) missing.push('Choose a Magic Initiate spell');
  const cantrips = [...(c.cantrips ?? (characterClass.chooseCantrip ? [c.cantrip] : characterClass.cantrips || []))];
  if (hasExtraCantripSlot(c) && c.extraCantrip) cantrips.push(c.extraCantrip);
  return { characterClass, ancestry, weapon, total, hp, ac, attack, damage, ability, missing, extraDice: (c.ancestry === 'human' ? 1 : 0) + (c.classId === 'rogue' ? 3 : 0), features: characterClass.features.filter(f => f.level <= c.level), cantrips };
}
