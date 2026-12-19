import { ABILITIES, ANCESTRIES, ARMOR, CLASSES, INITIATE_CASTING_ABILITIES, INITIATE_CLASSES, ORIGIN_FEATS, ORIGIN_FEAT_SLOTS, RULES_MODES, STYLES, WEAPONS, initiateAttackSlotFor, isElfAttackCantrip, originFeatSlotsFor, weaponsFor } from './data.js';
import { cantripsFor, defaultCantripsFor, extraCantripChoicesFor, hasExtraCantripSlot } from './cantrips.js';
import { normaliseSpellSelections } from './spells.js';

export const STORAGE_KEY = 'character-forge-v1';
export const NOTES_MAX_LENGTH = 4000;
export const DEFAULT_CHARACTER = {
  originFeat: '', humanOriginFeat: '',
  name: '', level: 1, edition: 'simplified', ancestry: 'human', otherAncestry: '', elfCantrip: '', classId: 'fighter',
  abilities: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
  weapon: 'longsword', shield: true, style: 'dueling', mageArmor: false,
  spells: [], spellChecks: [], cantrip: 'Mage Hand', extraCantrip: '', notes: '',
};

export const signed = value => value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
export const diceWithBonus = (dice, bonus) => bonus === 0 ? dice : `${dice} ${signed(bonus)}`;
export const hasStyle = c => c.classId === 'fighter' || (['paladin', 'ranger'].includes(c.classId) && c.level >= 2);
export const canShield = c => ['barbarian', 'fighter', 'paladin', 'ranger', 'cleric', 'druid'].includes(c.classId) && !WEAPONS[c.weapon].twoHanded;

export function initiateLists(character, feat = character.originFeat) {
  const classId = INITIATE_CLASSES.get(feat);
  if (!classId) return null;
  const cantrips = cantripsFor({ classId, edition: character.edition });
  const { spells, casting } = CLASSES.find(item => item.id === classId);
  return { cantrips, spells, casting };
}

export function normaliseCharacter(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const c = { ...DEFAULT_CHARACTER, ...source, abilities: { ...DEFAULT_CHARACTER.abilities } };
  for (const field of ['name', 'otherAncestry', 'elfCantrip', 'notes']) c[field] = typeof source[field] === 'string' ? source[field].slice(0, field === 'notes' ? NOTES_MAX_LENGTH : 120) : DEFAULT_CHARACTER[field];
  for (const a of ABILITIES) {
    const value = source.abilities?.[a.id];
    c.abilities[a.id] = typeof value === 'number' && Number.isInteger(value) ? Math.min(3, Math.max(-9, value)) : DEFAULT_CHARACTER.abilities[a.id];
  }
  c.level = Number(source.level) === 2 ? 2 : 1;
  if (typeof c.edition !== 'string' || !Object.hasOwn(RULES_MODES, c.edition)) c.edition = DEFAULT_CHARACTER.edition;
  if (!CLASSES.some(item => item.id === c.classId)) c.classId = DEFAULT_CHARACTER.classId;
  if (!ANCESTRIES.some(item => item.id === c.ancestry)) c.ancestry = DEFAULT_CHARACTER.ancestry;
  if (!STYLES.some(item => item.id === c.style)) c.style = DEFAULT_CHARACTER.style;
  const currentClass = CLASSES.find(item => item.id === c.classId);
  for (const { feat, cantrips, spell, castingAbility } of ORIGIN_FEAT_SLOTS) {
    if (!ORIGIN_FEATS.includes(c[feat])) c[feat] = '';
    const lists = initiateLists(c, c[feat]);
    const picks = Array.isArray(source[cantrips]) ? source[cantrips] : [];
    c[cantrips] = lists ? [0, 1].map(index => {
      const name = picks[index];
      return lists.cantrips.includes(name) && picks.indexOf(name) === index ? name : '';
    }) : [];
    c[spell] = lists?.spells.includes(source[spell]) ? source[spell] : '';
    const savedAbility = source[castingAbility];
    c[castingAbility] = lists
      ? (INITIATE_CASTING_ABILITIES.includes(savedAbility) ? savedAbility : currentClass.casting ?? lists.casting)
      : '';
  }
  c.mageArmor = Boolean(c.mageArmor) && c.classId === 'wizard';
  c.spellSelections = normaliseSpellSelections(source, currentClass);
  c.spells = c.spellSelections.filter(Boolean);
  const savedSpellChecks = Array.isArray(source.spellChecks) ? source.spellChecks : [];
  c.spellChecks = Array.from(
    { length: currentClass.spellCounterCount ?? 0 },
    (_, index) => savedSpellChecks[index] === true,
  );
  delete c.initiateSpellChecks;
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
  const allowed = weaponsFor(c);
  if (!allowed.includes(c.weapon)) c.weapon = allowed[0];
  c.shield = Boolean(c.shield) && canShield(c);
  // Keep the original field for older exports and single-cantrip saved characters.
  c.cantrip = c.cantrips[0] || '';
  return c;
}

export function calculate(c) {
  const rules = RULES_MODES[c.edition];
  const featSlots = originFeatSlotsFor(c);
  const characterClass = CLASSES.find(item => item.id === c.classId);
  const ancestry = ANCESTRIES.find(item => item.id === c.ancestry);
  const weapon = WEAPONS[c.weapon];
  const a = c.abilities;
  const total = Object.values(a).reduce((sum, value) => sum + value, 0);
  const averageHp = characterClass.hp / 2 + 1;
  const baseHp = characterClass.hp + a.con * c.level + averageHp * (c.level - 1)
    + (c.ancestry === 'dwarf' ? c.level : 0);
  const toughHp = featSlots.some(({ feat }) => c[feat] === 'Tough') ? 2 * c.level : 0;
  const hp = Math.max(c.level, baseHp) + toughHp;
  const armor = ARMOR[characterClass.armor === 'wizard' && c.mageArmor ? 'mageArmor' : characterClass.armor];
  const armorDex = Math.min(armor.dexCap ?? Infinity, a.dex);
  const ac = armor.baseAc + armorDex + (armor.usesCon ? a.con : 0)
    + (c.shield && canShield(c) ? 2 : 0) + (hasStyle(c) && c.style === 'defense' ? 1 : 0);
  let ability = weapon.ability;
  const initiateAttack = weapon.spell ? initiateAttackSlotFor(c, weapon) : undefined;
  if (weapon.spell) {
    ability = isElfAttackCantrip(c, weapon) ? 'int' : characterClass.casting;
    if (initiateAttack) ability = c[initiateAttack.castingAbility];
  }
  const attack = 2 + a[ability] + (hasStyle(c) && c.style === 'archery' && weapon.ranged ? 2 : 0);
  let damageBonus = weapon.save || ['firebolt', 'eldritchblast'].includes(weapon.id) ? 0 : a[ability];
  if (weapon.id === 'eldritchblast' && c.level >= 2) damageBonus = a.cha;
  if (hasStyle(c) && c.style === 'dueling' && !weapon.twoHanded && !weapon.spell) damageBonus += 2;
  const damage = `${diceWithBonus(weapon.dice, damageBonus)}${c.classId === 'rogue' ? ' +1d6' : ''}`;
  const missing = [];
  if (!c.name.trim()) missing.push('Add a character name');
  if (total !== 6) missing.push(`Assign ability bonuses totalling +6 (currently ${signed(total)})`);
  if (c.ancestry === 'other' && !c.otherAncestry.trim()) missing.push('Name your ancestry');
  if (c.ancestry === 'elf' && !c.elfCantrip.trim()) missing.push('Choose your extra elf cantrip');
  if (hasExtraCantripSlot(c) && !c.extraCantrip) missing.push('Choose your extra cantrip');
  if (characterClass.spellCount && c.spells.length !== characterClass.spellCount) missing.push(`Choose ${characterClass.spellCount - c.spells.length} more spell${characterClass.spellCount - c.spells.length === 1 ? '' : 's'}`);
  for (const { cantrips, spell, initiateLabel } of featSlots) {
    if (c[cantrips]?.includes('')) missing.push(`Choose two ${initiateLabel} cantrips`);
    if (c[cantrips]?.length && !c[spell]) missing.push(`Choose a ${initiateLabel} spell`);
  }
  const cantrips = [...(c.cantrips ?? (characterClass.chooseCantrip ? [c.cantrip] : characterClass.cantrips || []))];
  if (hasExtraCantripSlot(c) && c.extraCantrip) cantrips.push(c.extraCantrip);
  return { rules, characterClass, ancestry, weapon, armor, total, hp, ac, attack, damage, ability, initiateAttack, missing, features: characterClass.features.filter(f => f.level <= c.level), cantrips };
}
