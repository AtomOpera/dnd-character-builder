import { ORIGIN_FEAT_INFO, STYLES, originFeatSlotsFor } from './data.js';
import { calculate, canShield, hasStyle } from './model.js';

const cleanName = name => name.trim().replace(/\s+/g, ' ');
const magicKey = name => cleanName(name).toLowerCase();

export function summariseSheet(character, stats = calculate(character)) {
  const c = character;
  const featSlots = originFeatSlotsFor(c);
  const traits = [];
  const { name, baseAc, dexCap, bonusAbility, detail } = stats.armor;
  const formula = `${baseAc} + DEX${bonusAbility ? ` + ${bonusAbility.toUpperCase()}` : ''}${dexCap === undefined ? '' : `, max +${dexCap} from DEX`}`;
  const equipment = [
    {
      id: 'attack',
      text: `${stats.weapon.name}${c.shield && canShield(c) ? ' · Shield' : ''}`,
      ...(stats.weapon.info && { info: stats.weapon.info }),
    },
    { id: 'armor', text: `${name} (${formula})`, detail },
  ];

  if (c.ancestry === 'other') {
    traits.push({ id: 'ancestry', text: 'Custom ancestry; agree traits with your DM.', info: 'Choose your custom ancestry’s traits with your DM, including any senses, resistances, or special abilities. Record the agreed rules in your notes.', sourceType: 'ancestry', source: cleanName(c.otherAncestry) || stats.ancestry.name });
  } else if (stats.ancestry.traits) {
    stats.ancestry.traits.forEach((trait, index) => traits.push({ id: `ancestry-${index}`, ...trait, sourceType: 'ancestry', source: stats.ancestry.name }));
    if (stats.ancestryLineage) {
      const { name, detail, info } = stats.ancestryLineage;
      const casting = c.ancestryCastingAbility && `${c.ancestryCastingAbility.toUpperCase()} casting`;
      traits.push({
        id: 'ancestry-lineage',
        text: name,
        sourceType: 'ancestry',
        source: stats.ancestry.name,
        detail: [detail, casting].filter(Boolean).join(' · '),
        ...(info && { info }),
      });
    }
  } else if (c.ancestry !== 'human') {
    traits.push({ id: 'ancestry', text: stats.ancestry.benefit, info: stats.ancestry.info, sourceType: 'ancestry', source: stats.ancestry.name });
  }

  stats.features.forEach((feature, index) => {
    // The chosen style and selected spell carry the more useful version of
    // these rules elsewhere on the sheet.
    if (feature.sheetText === false || feature.spell) return;
    const choices = feature.metamagic ? c.metamagic.filter(Boolean).join(' · ') : '';
    traits.push({
      id: feature.metamagic ? 'metamagic' : `class-${index}`,
      sourceType: 'class',
      source: stats.characterClass.name,
      text: feature.sheetText ?? feature.text,
      ...(feature.info && { info: feature.info }),
      ...(choices && { detail: choices }),
    });
  });

  if (hasStyle(c)) {
    const style = STYLES.find(item => item.id === c.style);
    equipment.push({ id: 'style', text: `${style.name} fighting style` });
  }

  const magic = new Map();
  const ancestryCantrip = `${stats.ancestry.name} cantrip`;
  const ancestrySpell = `${stats.ancestry.name} spell`;
  const addMagic = (name, kind) => {
    const text = cleanName(name);
    if (!text) return;
    const key = magicKey(text);
    const entry = magic.get(key) ?? { id: `magic-${key}`, text, kinds: new Set() };
    if (kind !== ancestryCantrip) entry.text = text;
    entry.kinds.add(kind);
    magic.set(key, entry);
  };
  stats.cantrips.forEach(name => addMagic(name, 'cantrip'));
  if (c.ancestry === 'elf') addMagic(c.elfCantrip, ancestryCantrip);
  stats.ancestryMagic.cantrips.forEach(name => addMagic(name, ancestryCantrip));
  stats.ancestryMagic.spells.forEach(name => addMagic(name, ancestrySpell));
  c.spells.forEach(name => addMagic(name, 'spell'));
  for (const { feat, label, ancestry, cantrips, spell, castingAbility, initiateLabel } of featSlots) {
    if (c[feat]) traits.push({
      id: feat,
      sourceType: ancestry ? 'ancestry' : 'origin',
      text: `${label} · ${c[feat]}`,
      info: ORIGIN_FEAT_INFO[c[feat]],
      ...(c[castingAbility] && { detail: `${c[castingAbility].toUpperCase()} casting` }),
    });
    c[cantrips]?.forEach(name => addMagic(name, `${initiateLabel} cantrip`));
    if (c[spell]) addMagic(c[spell], `${initiateLabel} spell`);
  }
  if (c.mageArmor) addMagic('Mage Armor', 'active');

  // A damage cantrip already has a named attack entry and calculated stats.
  // Keep any ancestry or feat sources with that attack.
  if (stats.weapon.spell) {
    const attack = magic.get(magicKey(stats.weapon.name));
    if (attack) {
      const sources = featSlots.map(({ initiateLabel }) => `${initiateLabel} cantrip`)
        .filter(label => attack.kinds.has(label));
      if (attack.kinds.has(ancestryCantrip)) sources.unshift(ancestryCantrip);
      if (sources.length) equipment[0].detail = sources.join(' · ');
    }
    magic.delete(magicKey(stats.weapon.name));
  }

  const spells = [...magic.values()].map(({ id, text, kinds }) => {
    const details = [];
    if (kinds.has(ancestryCantrip)) details.push(ancestryCantrip);
    else if (kinds.has('cantrip')) details.push('Cantrip');
    if (kinds.has(ancestrySpell)) details.push(ancestrySpell);
    for (const { initiateLabel } of featSlots) {
      const cantrip = `${initiateLabel} cantrip`;
      const spell = `${initiateLabel} spell`;
      if (kinds.has(cantrip)) details.push(cantrip);
      if (kinds.has(spell)) details.push(spell);
    }
    const feature = stats.features.find(item => item.spell && magicKey(item.spell) === magicKey(text));
    if (feature) {
      const effect = typeof feature.spellEffect === 'string'
        ? feature.spellEffect
        : feature.spellEffect?.[stats.rules.referenceEdition];
      if (effect) details.push(effect);
    }
    if (kinds.has('active')) details.push('Active');
    return { id, text, ...(details.length ? { detail: details.join(' · ') } : {}) };
  });

  const orderedTraits = ['ancestry', 'class', 'origin'].flatMap(sourceType =>
    traits.filter(item => item.sourceType === sourceType));

  return [
    { id: 'traits', title: 'TRAITS & FEATURES', items: orderedTraits },
    { id: 'equipment', title: 'ATTACK & EQUIPMENT', items: equipment },
    { id: 'magic', title: 'MAGIC & SPELLS', items: spells },
  ].filter(section => section.items.length > 0);
}
