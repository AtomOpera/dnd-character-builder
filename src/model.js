import { ABILITIES, ANCESTRIES, ARMOR, CLASSES, INITIATE_CASTING_ABILITIES, INITIATE_CLASSES, METAMAGIC_OPTIONS, ORIGIN_FEATS, ORIGIN_FEAT_SLOTS, RULES_MODES, STYLES, WEAPONS, ancestryLineageFor, ancestryMagicFor, initiateAttackSlotFor, isElfAttackCantrip, originFeatSlotsFor, weaponsFor } from './data.js';
import { cantripsFor, defaultCantripsFor, extraCantripChoicesFor, hasExtraCantripSlot } from './cantrips.js';
import { normaliseSpellSelections, spellCountFor } from './spells.js';

export const STORAGE_KEY = 'character-forge-v1';
export const NOTES_MAX_LENGTH = 4000;
const CANTRIP_FIELDS = [
  'cantrips', 'extraCantrip', 'elfCantrip', 'ancestryLineage',
  ...ORIGIN_FEAT_SLOTS.map(({ cantrips }) => cantrips),
];
export const DEFAULT_CHARACTER = {
  originFeat: '', humanOriginFeat: '',
  name: '', level: 1, edition: 'simplified', ancestry: 'human', otherAncestry: '', elfCantrip: '', classId: 'fighter',
  abilities: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
  weapon: 'crossbow', shield: false, style: 'archery', mageArmor: false,
  spells: [], spellChecks: [], cantrip: 'Mage Hand', extraCantrip: '', notes: '', currentHp: null,
};

export const signed = value => value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
export const diceWithBonus = (dice, bonus) => bonus === 0 ? dice : `${dice} ${signed(bonus)}`;
export const hasStyle = c => c.classId === 'fighter' || (['paladin', 'ranger'].includes(c.classId) && c.level >= 2);
export const canShield = c => ['barbarian', 'fighter', 'paladin', 'ranger', 'cleric', 'druid'].includes(c.classId) && !WEAPONS[c.weapon].twoHanded;
export const hasMetamagic = c => c.classId === 'sorcerer' && c.level >= 2;

export function initiateLists(character, feat = character.originFeat) {
  const classId = INITIATE_CLASSES.get(feat);
  if (!classId) return null;
  const cantrips = cantripsFor({ classId, edition: character.edition });
  const { spells, casting } = CLASSES.find(item => item.id === classId);
  return { cantrips, spells, casting };
}

export function updateCharacter(character, patch) {
  const changingClass = Object.hasOwn(patch, 'classId') && patch.classId !== character.classId;
  const changingAncestry = Object.hasOwn(patch, 'ancestry') && patch.ancestry !== character.ancestry;
  const learningCantrip = !Object.hasOwn(patch, 'weapon') &&
    CANTRIP_FIELDS.some(field => Object.hasOwn(patch, field));
  const next = normaliseCharacter(
    {
      ...character,
      ...(changingClass && { style: undefined }),
      ...(changingAncestry && { ancestryCastingAbility: undefined }),
      ...patch,
    },
    learningCantrip ? weaponsFor(character) : undefined,
  );
  if (!Object.hasOwn(patch, 'currentHp')) {
    const previousMaximum = maximumHitPoints(character);
    const hpOffset = currentHitPoints(character, previousMaximum) - previousMaximum;
    next.currentHp = Math.max(0, maximumHitPoints(next) + hpOffset);
  }
  return next;
}

function maximumHitPoints(c, characterClass = CLASSES.find(item => item.id === c.classId)) {
  const averageGain = characterClass.hp / 2 + 1;
  const base = characterClass.hp + c.abilities.con * c.level + averageGain * (c.level - 1)
    + (c.ancestry === 'dwarf' ? c.level : 0);
  const toughBonus = originFeatSlotsFor(c).some(({ feat }) => c[feat] === 'Tough') ? 2 * c.level : 0;
  return Math.max(c.level, base) + toughBonus;
}

function currentHitPoints(c, maximum) {
  return Number.isInteger(c.currentHp) ? Math.max(0, c.currentHp) : maximum;
}

export function normaliseCharacter(input = {}, previousAttacks) {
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
  const ancestry = ANCESTRIES.find(item => item.id === c.ancestry)
    ?? ANCESTRIES.find(item => item.id === DEFAULT_CHARACTER.ancestry);
  c.ancestry = ancestry.id;
  if (!STYLES.some(item => item.id === source.style)) {
    c.style = c.classId === 'fighter' ? DEFAULT_CHARACTER.style : 'dueling';
  }
  const currentClass = CLASSES.find(item => item.id === c.classId);
  c.ancestryLineage = ancestryLineageFor(ancestry, source.ancestryLineage)?.id ?? '';
  c.ancestryCastingAbility = ancestry.defaultCastingAbility
    ? (INITIATE_CASTING_ABILITIES.includes(source.ancestryCastingAbility)
        ? source.ancestryCastingAbility
        : currentClass.casting ?? ancestry.defaultCastingAbility)
    : '';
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
  c.mageArmor = Boolean(c.mageArmor) && Boolean(currentClass.spells?.includes('Mage Armor'));
  c.spellSelections = normaliseSpellSelections(source, currentClass, c.level);
  c.spells = c.spellSelections.filter(Boolean);
  const savedSpellChecks = Array.isArray(source.spellChecks) ? source.spellChecks : [];
  const { spellCounterCount = 0, level2SpellCounterCount = spellCounterCount } = currentClass;
  c.spellChecks = Array.from(
    { length: c.level === 2 ? level2SpellCounterCount : spellCounterCount },
    (_, index) => savedSpellChecks[index] === true,
  );
  const savedMetamagic = Array.isArray(source.metamagic) ? source.metamagic : [];
  c.metamagic = c.classId === 'sorcerer' ? [0, 1].map(index => {
    const name = savedMetamagic[index];
    return METAMAGIC_OPTIONS.includes(name) && savedMetamagic.indexOf(name) === index ? name : '';
  }) : [];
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
  const learnedAttack = previousAttacks &&
    allowed.find(id => WEAPONS[id].spell && !previousAttacks.includes(id));
  c.weapon = learnedAttack ?? (allowed.includes(c.weapon) ? c.weapon : DEFAULT_CHARACTER.weapon);
  c.shield = Boolean(c.shield) && canShield(c);
  // Keep the original field for older exports and single-cantrip saved characters.
  c.cantrip = c.cantrips[0] || '';
  c.currentHp = currentHitPoints(c, maximumHitPoints(c, currentClass));
  return c;
}

export function calculate(c) {
  const rules = RULES_MODES[c.edition];
  const featSlots = originFeatSlotsFor(c);
  const characterClass = CLASSES.find(item => item.id === c.classId);
  const ancestry = ANCESTRIES.find(item => item.id === c.ancestry);
  const ancestryLineage = ancestryLineageFor(ancestry, c.ancestryLineage);
  const ancestryMagic = ancestryMagicFor(c, ancestry);
  const weapon = WEAPONS[c.weapon];
  const a = c.abilities;
  const total = Object.values(a).reduce((sum, value) => sum + value, 0);
  const hp = maximumHitPoints(c, characterClass);
  const currentHp = currentHitPoints(c, hp);
  const armor = ARMOR[c.mageArmor ? 'mageArmor' : characterClass.armor];
  const armorDex = Math.min(armor.dexCap ?? Infinity, a.dex);
  const ac = armor.baseAc + armorDex + (armor.bonusAbility ? a[armor.bonusAbility] : 0)
    + (c.shield && canShield(c) ? 2 : 0) + (hasStyle(c) && c.style === 'defense' ? 1 : 0);
  const martialArts = c.classId === 'monk' && weapon.monkWeapon;
  let ability = weapon.ability;
  if (martialArts) ability = a.dex >= a.str ? 'dex' : 'str';
  const initiateAttack = weapon.spell ? initiateAttackSlotFor(c, weapon) : undefined;
  if (weapon.spell) {
    ability = isElfAttackCantrip(c, weapon) ? 'int' : characterClass.casting;
    if (ancestryMagic.cantrips.includes(weapon.name)) ability = c.ancestryCastingAbility;
    if (initiateAttack) ability = c[initiateAttack.castingAbility];
  }
  const attack = 2 + a[ability] + (hasStyle(c) && c.style === 'archery' && weapon.ranged && !weapon.spell ? 2 : 0);
  const saveAbility = rules.referenceEdition === '5e' ? weapon.legacySave ?? weapon.save : weapon.save;
  const save = saveAbility ? `${saveAbility.toUpperCase()} save` : '';
  let damageBonus = saveAbility || weapon.damageUsesAbility === false ? 0 : a[ability];
  if (weapon.id === 'eldritchblast' && c.level >= 2) damageBonus = a.cha;
  if (hasStyle(c) && c.style === 'dueling' && !weapon.twoHanded && !weapon.spell) damageBonus += 2;
  const dice = rules.referenceEdition === '5e' ? weapon.legacyDice ?? weapon.dice : weapon.dice;
  const baseDamage = diceWithBonus(martialArts ? '1d6' : dice, damageBonus);
  const damage = c.classId === 'rogue'
    ? `${weapon.id === 'tollthedead' ? `(${baseDamage})` : baseDamage} +1d6`
    : baseDamage;
  const missing = [];
  if (!c.name.trim()) missing.push('Add a character name');
  if (total !== 6) missing.push(`Assign ability bonuses totalling +6 (currently ${signed(total)})`);
  if (c.ancestry === 'other' && !c.otherAncestry.trim()) missing.push('Name your ancestry');
  if (c.ancestry === 'elf' && !c.elfCantrip.trim()) missing.push('Choose your extra elf cantrip');
  if (ancestry.lineages && !ancestryLineage) missing.push(`Choose your ${ancestry.lineageLabel.toLowerCase()}`);
  if (hasExtraCantripSlot(c) && !c.extraCantrip) missing.push('Choose your extra cantrip');
  const spellsRemaining = spellCountFor(characterClass, c.level) - c.spells.length;
  if (spellsRemaining > 0) missing.push(`Choose ${spellsRemaining} more spell${spellsRemaining === 1 ? '' : 's'}`);
  if (hasMetamagic(c) && c.metamagic.includes('')) missing.push('Choose two Metamagic options');
  for (const { cantrips, spell, initiateLabel } of featSlots) {
    if (c[cantrips]?.includes('')) missing.push(`Choose two ${initiateLabel} cantrips`);
    if (c[cantrips]?.length && !c[spell]) missing.push(`Choose a ${initiateLabel} spell`);
  }
  const cantrips = [...(c.cantrips ?? (characterClass.chooseCantrip ? [c.cantrip] : characterClass.cantrips || []))];
  if (hasExtraCantripSlot(c) && c.extraCantrip) cantrips.push(c.extraCantrip);
  return { rules, characterClass, ancestry, ancestryLineage, ancestryMagic, weapon, armor, total, hp, currentHp, ac, attack, save, damage, ability, initiateAttack, missing, features: characterClass.features.filter(f => f.level <= c.level), cantrips };
}
