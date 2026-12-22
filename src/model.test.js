import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, WEAPONS, attackCantripsFor, attackOptionsFor, weaponsFor } from './data.js';
import { cantripsFor } from './cantrips.js';
import { DEFAULT_CHARACTER, normaliseCharacter, updateCharacter, calculate } from './model.js';

const build = patch => normaliseCharacter({ ...DEFAULT_CHARACTER, ...patch });

test('every class starts with six zero modifiers and a Crossbow, and retains saved allocations', () => {
  const abilities = { str: 0, dex: 3, con: 3, int: 0, wis: 1, cha: -1 };
  for (const { id: classId } of CLASSES) {
    const fresh = normaliseCharacter({ classId });
    assert.equal(fresh.weapon, 'crossbow');
    assert.ok(weaponsFor(fresh).includes('crossbow'));
    assert.deepEqual(fresh.abilities, { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 });
    assert.equal(calculate(fresh).total, 0);
    const saved = normaliseCharacter({ ...fresh, abilities });
    assert.deepEqual(saved.abilities, abilities);
    assert.equal(calculate(saved).total, 6);
  }
});

test('new characters default to Simplified and saved rules editions are retained', () => {
  assert.equal(normaliseCharacter().edition, 'simplified');
  assert.equal(normaliseCharacter({ edition: 'invalid' }).edition, 'simplified');
  for (const edition of ['5e', '5.5e', 'simplified']) {
    const saved = normaliseCharacter({ classId: 'wizard', edition, extraCantrip: 'True Strike', weapon: 'truestrike' });
    assert.equal(saved.edition, edition);
    assert.equal(saved.weapon, edition === '5e' ? 'crossbow' : 'truestrike');
  }
});

test('new and older saved characters start at full HP for their calculated maximum', () => {
  for (const { id: classId } of CLASSES) for (const level of [1, 2]) {
    const character = normaliseCharacter({ classId, level, ancestry: 'dwarf', edition: '5.5e', originFeat: 'Tough', abilities: { con: 2 } });
    const stats = calculate(character);
    assert.equal(character.currentHp, stats.hp, `${classId}/${level}`);
    assert.equal(stats.currentHp, stats.hp);
    assert.deepEqual(normaliseCharacter(JSON.parse(JSON.stringify(character))), character);
  }
  const lowHp = build({ classId: 'wizard', abilities: { con: -9 } });
  assert.equal(lowHp.currentHp, 1);
});

test('current HP saves below or above the maximum and does not change other stats', () => {
  const full = build({ abilities: { con: 1 } });
  const original = calculate(full);
  for (const currentHp of [0, 3, original.hp, original.hp + 5]) {
    const character = updateCharacter(full, { currentHp });
    const saved = normaliseCharacter(JSON.parse(JSON.stringify(character)));
    assert.equal(saved.currentHp, currentHp);
    const stats = calculate(saved);
    assert.equal(stats.currentHp, currentHp);
    for (const key of ['hp', 'ac', 'attack', 'damage']) assert.equal(stats[key], original[key]);
  }
});

test('HP can exceed the maximum, cannot fall below zero, and rejects corrupt saved values', () => {
  const character = build();
  assert.equal(updateCharacter(character, { currentHp: -1 }).currentHp, 0);
  assert.equal(updateCharacter(character, { currentHp: character.currentHp + 1 }).currentHp, character.currentHp + 1);
  const damaged = updateCharacter(character, { currentHp: character.currentHp - 1 });
  assert.equal(damaged.currentHp, character.currentHp - 1);
  assert.equal(updateCharacter(damaged, { currentHp: damaged.currentHp + 1 }).currentHp, character.currentHp);
  for (const currentHp of [null, undefined, '3', NaN, Infinity, 1.5]) {
    const saved = build({ currentHp });
    assert.equal(saved.currentHp, calculate(saved).hp);
  }
});

test('maximum HP changes preserve damage or bonus HP and unrelated edits preserve current HP', () => {
  const full = build({ edition: '5.5e', abilities: { con: 1 } });
  const wounded = updateCharacter(full, { currentHp: full.currentHp - 3 });
  const boosted = updateCharacter(full, { currentHp: full.currentHp + 5 });
  for (const patch of [
    { level: 2 }, { classId: 'wizard' }, { ancestry: 'dwarf' },
    { abilities: { ...full.abilities, con: 3 } }, { originFeat: 'Tough' }, { humanOriginFeat: 'Tough' },
  ]) {
    const healthy = updateCharacter(full, patch);
    assert.equal(healthy.currentHp, calculate(healthy).hp);
    const changed = updateCharacter(wounded, patch);
    assert.equal(changed.currentHp, calculate(changed).hp - 3, JSON.stringify(patch));
    assert.deepEqual(normaliseCharacter(JSON.parse(JSON.stringify(changed))), changed);
    const withBonus = updateCharacter(boosted, patch);
    assert.equal(withBonus.currentHp, calculate(withBonus).hp + 5, JSON.stringify(patch));
    assert.deepEqual(normaliseCharacter(JSON.parse(JSON.stringify(withBonus))), withBonus);
  }
  for (const patch of [{ name: 'Rowan' }, { notes: 'Camped by the river.' }, { weapon: 'longsword' }, { style: 'dueling' }]) {
    assert.equal(updateCharacter(wounded, patch).currentHp, wounded.currentHp);
    assert.equal(updateCharacter(boosted, patch).currentHp, boosted.currentHp);
  }
  const lowerMaximum = updateCharacter(wounded, { abilities: { ...full.abilities, con: -9 } });
  assert.equal(lowerMaximum.currentHp, 0);
  assert.equal(updateCharacter(wounded, { level: 2, currentHp: 2 }).currentHp, 2);
});

test('fighter starts with a Crossbow and Archery and can choose Dueling', () => {
  const fighter = build();
  const stats = calculate(fighter);
  assert.equal(fighter.style, 'archery');
  assert.equal(stats.hp, 10);
  assert.equal(stats.ac, 13);
  assert.equal(stats.attack, 4);
  assert.equal(stats.damage, '1d8');
  const duelist = build({ weapon: 'longsword', shield: true, style: 'dueling' });
  const melee = calculate(duelist);
  assert.equal(melee.ac, 15);
  assert.equal(melee.damage, '1d8 +2');
  assert.equal(normaliseCharacter(duelist).style, 'dueling');
  assert.equal(updateCharacter(duelist, { classId: 'fighter' }).style, 'dueling');
  const ranger = updateCharacter(fighter, { classId: 'ranger' });
  assert.equal(ranger.style, 'dueling');
  assert.equal(updateCharacter(ranger, { classId: 'fighter' }).style, 'archery');
});

test('two-handed weapons disable shields and dueling; archery applies to ranged attacks', () => {
  const abilities = { str: 2, dex: 2 };
  const greatsword = build({ abilities, weapon: 'greatsword', shield: true });
  assert.equal(greatsword.shield, false);
  assert.equal(calculate(greatsword).damage, '2d6 +2');
  assert.equal(calculate(greatsword).ac, 15);
  assert.equal(calculate(build({ abilities, weapon: 'longbow', style: 'archery' })).attack, 6);
  assert.equal(calculate(build({ abilities, weapon: 'longsword', style: 'archery' })).attack, 4);
  assert.equal(calculate(build({ abilities, weapon: 'trident', style: 'dueling' })).damage, '1d8 +4');
});

test('dwarf HP scales by level and uses documented average gain', () => {
  const dwarf = build({ classId: 'barbarian', ancestry: 'dwarf', abilities: { con: 1 } });
  assert.equal(calculate(dwarf).hp, 14);
  assert.equal(calculate(build({ ...dwarf, level: 2 })).hp, 23);
});

test('Tough adds 2 HP per level once from either active origin feat slot', () => {
  for (const edition of ['5e', '5.5e']) for (const level of [1, 2]) {
    const human = build({ edition, level });
    const baseHp = calculate(human).hp;
    const regularFeat = build({ ...human, originFeat: 'Tough' });
    const humanFeat = build({ ...human, humanOriginFeat: 'Tough' });
    const bothFeats = build({ ...regularFeat, humanOriginFeat: 'Tough' });
    for (const character of [regularFeat, humanFeat, bothFeats]) {
      assert.equal(calculate(character).hp, baseHp + 2 * level);
    }
    assert.equal(calculate(build({ ...regularFeat, edition: 'simplified' })).hp, baseHp);
    assert.equal(calculate(build({ ...humanFeat, edition: 'simplified' })).hp, baseHp + 2 * level);
    assert.equal(calculate(build({ ...bothFeats, edition: 'simplified' })).hp, baseHp + 2 * level);

    const dwarf = build({ ...humanFeat, ancestry: 'dwarf' });
    assert.equal(calculate(dwarf).hp, baseHp + level);
    assert.equal(calculate(build({ ...dwarf, originFeat: 'Tough' })).hp, baseHp + 3 * level);
    assert.equal(calculate(build({ ...dwarf, edition: 'simplified', originFeat: 'Tough' })).hp, baseHp + level);
  }

  const lowConstitution = build({ classId: 'wizard', edition: '5.5e', abilities: { con: -9 } });
  assert.equal(calculate(lowConstitution).hp, 1);
  assert.equal(calculate(build({ ...lowConstitution, originFeat: 'Tough' })).hp, 3);
});

test('class and edition changes remove incompatible weapons and spells', () => {
  const wizard = build({ classId: 'wizard', extraCantrip: 'True Strike', weapon: 'truestrike', spells: ['Shield', 'Hex', 'Shield'] });
  assert.deepEqual(wizard.spells, ['Shield']);
  assert.equal(wizard.shield, false);
  assert.equal(build({ ...wizard, edition: '5e' }).weapon, 'crossbow');
  const fighter = normaliseCharacter({ ...wizard, classId: 'fighter' });
  assert.equal(fighter.weapon, 'crossbow');
  assert.deepEqual(fighter.spells, []);
});

test('wizard spell attacks use INT, Mage Armor changes AC', () => {
  const wizard = build({ classId: 'wizard', extraCantrip: 'True Strike', weapon: 'truestrike', mageArmor: true, abilities: { str: -1, dex: 1, con: 1, int: 3, wis: 1, cha: 1 } });
  const stats = calculate(wizard);
  assert.equal(stats.ac, 14);
  assert.equal(stats.attack, 5);
  assert.equal(stats.damage, '1d8 +3');
});

test('learning True Strike through Magic Initiate (Wizard) unlocks the attack', () => {
  for (const [edition, feat, cantrips] of [
    ['5.5e', 'originFeat', 'initiateCantrips'],
    ['5.5e', 'humanOriginFeat', 'humanInitiateCantrips'],
    ['simplified', 'humanOriginFeat', 'humanInitiateCantrips'],
  ]) {
    const fighter = build({ edition, abilities: { str: 3, int: 2 }, [feat]: 'Magic Initiate (Wizard)' });
    assert.equal(weaponsFor(fighter).includes('truestrike'), false);

    const learned = build({ ...fighter, [cantrips]: ['True Strike', 'Mage Hand'] });
    assert.deepEqual(learned[cantrips], ['True Strike', 'Mage Hand']);
    assert.ok(weaponsFor(learned).includes('truestrike'));
    const selected = build({ ...learned, weapon: 'truestrike' });
    const saved = normaliseCharacter(JSON.parse(JSON.stringify(selected)));
    assert.equal(saved.weapon, 'truestrike');
    const stats = calculate(saved);
    assert.equal(stats.ability, 'int');
    assert.equal(stats.attack, 4);
    assert.equal(stats.damage, '1d8 +2');

    for (const update of [{ [feat]: 'Alert' }, { [cantrips]: ['Light', 'Mage Hand'] }, { edition: '5e' }]) {
      const changed = build({ ...saved, ...update });
      assert.equal(changed.weapon, 'crossbow');
      assert.equal(weaponsFor(changed).includes('truestrike'), false);
    }
    const inactive = build({ ...saved, ...(
      feat === 'originFeat' ? { edition: 'simplified' } : { ancestry: 'dwarf' }
    ) });
    assert.equal(inactive.weapon, 'crossbow');
  }

  const bard = build({ classId: 'bard', edition: '5.5e', cantrips: ['True Strike'], weapon: 'truestrike', abilities: { int: 1, cha: 3 } });
  assert.equal(calculate(bard).ability, 'cha');
  const clericInitiate = build({ edition: '5.5e', originFeat: 'Magic Initiate (Cleric)', initiateCantrips: ['True Strike'], weapon: 'truestrike' });
  assert.equal(clericInitiate.weapon, 'crossbow');
});

test('Magic Initiate feats save their own casting ability and True Strike uses its source', () => {
  const warlock = build({
    edition: '5.5e',
    classId: 'warlock',
    abilities: { int: 1, wis: 2, cha: 3 },
    originFeat: 'Magic Initiate (Cleric)',
    initiateCastingAbility: 'int',
    humanOriginFeat: 'Magic Initiate (Wizard)',
    humanInitiateCantrips: ['Mage Hand', 'True Strike'],
    weapon: 'truestrike',
  });
  assert.equal(warlock.humanInitiateCastingAbility, 'cha');
  assert.equal(weaponsFor(warlock).filter(id => id === 'truestrike').length, 1);
  assert.equal(calculate(warlock).attack, 5);
  assert.equal(calculate(warlock).damage, '1d8 +3');

  const saved = normaliseCharacter(JSON.parse(JSON.stringify({
    ...warlock,
    humanInitiateCastingAbility: 'wis',
  })));
  assert.equal(saved.initiateCastingAbility, 'int');
  assert.equal(saved.humanInitiateCastingAbility, 'wis');
  assert.equal(calculate(saved).ability, 'wis');
  assert.equal(calculate(saved).attack, 4);
  assert.equal(calculate(saved).damage, '1d8 +2');
  assert.equal(calculate(build({ ...saved, classId: 'wizard' })).ability, 'wis');
  assert.equal(calculate(build({ ...saved, extraCantrip: 'Eldritch Blast', weapon: 'eldritchblast' })).ability, 'cha');

  const removed = build({ ...saved, humanOriginFeat: 'Alert' });
  assert.equal(removed.humanInitiateCastingAbility, '');
  assert.equal(removed.weapon, 'crossbow');
  assert.equal(calculate(build({ ...saved, humanOriginFeat: 'Alert', cantrips: ['True Strike'] })).ability, 'cha');

  const dwarf = build({ ...saved, ancestry: 'dwarf' });
  assert.equal(dwarf.humanInitiateCastingAbility, 'wis');
  assert.equal(dwarf.weapon, 'crossbow');
  assert.equal(calculate(build({ ...dwarf, ancestry: 'human', weapon: 'truestrike' })).ability, 'wis');
});

test('learning an attack cantrip equips it and removing it falls back to Crossbow', () => {
  for (const { setup, learned, removed, weapon } of [
    { setup: { classId: 'wizard' }, learned: { cantrips: ['Fire Bolt', 'Mage Hand'] }, removed: { cantrips: ['Light', 'Mage Hand'] }, weapon: 'firebolt' },
    { setup: { classId: 'druid' }, learned: { extraCantrip: 'Shillelagh' }, removed: { extraCantrip: '' }, weapon: 'shillelagh' },
    { setup: { ancestry: 'elf' }, learned: { elfCantrip: 'True Strike' }, removed: { elfCantrip: 'Light' }, weapon: 'truestrike' },
    { setup: { humanOriginFeat: 'Magic Initiate (Wizard)' }, learned: { humanInitiateCantrips: ['Fire Bolt'] }, removed: { humanInitiateCantrips: [''] }, weapon: 'firebolt' },
    { setup: { edition: '5.5e', originFeat: 'Magic Initiate (Cleric)' }, learned: { initiateCantrips: ['Toll the Dead'] }, removed: { initiateCantrips: ['Guidance'] }, weapon: 'tollthedead' },
  ]) {
    const fresh = build(setup);
    assert.deepEqual(attackOptionsFor(fresh).find(({ id }) => id === weapon), { id: weapon, disabled: true });
    const equipped = updateCharacter(fresh, learned);
    assert.equal(equipped.weapon, weapon);
    assert.ok(weaponsFor(equipped).includes(weapon));
    assert.deepEqual(attackOptionsFor(equipped).find(({ id }) => id === weapon), { id: weapon, disabled: false });
    assert.equal(normaliseCharacter(equipped).weapon, weapon);
    const overridden = updateCharacter(equipped, { weapon: 'crossbow' });
    assert.equal(updateCharacter(overridden, learned).weapon, 'crossbow');
    assert.equal(normaliseCharacter(overridden).weapon, 'crossbow');

    const reverted = updateCharacter(equipped, removed);
    assert.equal(reverted.weapon, 'crossbow');
    assert.equal(weaponsFor(reverted).includes(weapon), false);
    assert.deepEqual(attackOptionsFor(reverted).find(({ id }) => id === weapon), { id: weapon, disabled: true });
  }

  const wizard = build({ classId: 'wizard', cantrips: ['True Strike', 'Mage Hand'], weapon: 'truestrike' });
  const swapped = updateCharacter(wizard, { cantrips: ['Fire Bolt', 'Mage Hand'] });
  assert.equal(swapped.weapon, 'firebolt');
  assert.equal(updateCharacter(swapped, { extraCantrip: 'Light' }).weapon, 'firebolt');
});

test('unlearned attack options reflect the active class, ancestry, feat, and rules mode without duplicates', () => {
  const wizard = build({
    classId: 'wizard',
    ancestry: 'elf',
    edition: '5.5e',
    originFeat: 'Magic Initiate (Druid)',
    humanOriginFeat: 'Magic Initiate (Cleric)',
  });
  const unlearned = character => attackOptionsFor(character).filter(({ disabled }) => disabled).map(({ id }) => id);
  const wizardAttacks = ['truestrike', 'tollthedead', 'firebolt', 'createbonfire', 'poisonspray', 'rayoffrost', 'mindsliver'];
  const withDruidFeat = unlearned(wizard);
  assert.equal(withDruidFeat.length, wizardAttacks.length + 2);
  assert.deepEqual(new Set(withDruidFeat), new Set([...wizardAttacks, 'shillelagh', 'thornwhip']));
  assert.deepEqual(unlearned(updateCharacter(wizard, { edition: '5e' })), withDruidFeat.filter(id => id !== 'truestrike'));
  assert.deepEqual(unlearned(updateCharacter(wizard, { edition: 'simplified' })), wizardAttacks);
  assert.deepEqual(unlearned(build()), []);
});

test('feat and Elf attack cantrips unlock when learned, including for martial classes', () => {
  for (const [featClass, weapon, cantrip] of [
    ['Cleric', 'tollthedead', 'Toll the Dead'],
    ['Druid', 'shillelagh', 'Shillelagh'],
    ['Wizard', 'firebolt', 'Fire Bolt'],
  ]) {
    const human = build({
      humanOriginFeat: `Magic Initiate (${featClass})`,
      humanInitiateCastingAbility: 'cha',
      abilities: { cha: 3, int: 2 },
    });
    assert.equal(weaponsFor(human).includes(weapon), false);
    const learned = build({ ...human, humanInitiateCantrips: [cantrip], weapon });
    assert.equal(learned.weapon, weapon);
    assert.equal(calculate(learned).ability, 'cha');
    assert.equal(calculate(learned).attack, 5);

    const elf = build({ ...learned, ancestry: 'elf', elfCantrip: cantrip });
    if (featClass === 'Druid') {
      assert.equal(weaponsFor(elf).includes(weapon), false);
    } else {
      assert.equal(elf.weapon, weapon);
      assert.equal(calculate(elf).ability, 'int');
    }
    assert.equal(weaponsFor(build({ ...elf, elfCantrip: 'Mage Hand' })).includes(weapon), false);
  }
});

test('druids share bard and warlock light armor and can add a shield', () => {
  for (const edition of ['5e', '5.5e']) for (const level of [1, 2]) for (const dex of [-2, 0, 2, 3]) {
    const patch = { edition, level, weapon: 'dagger', shield: false, abilities: { ...DEFAULT_CHARACTER.abilities, dex } };
    const druid = build({ ...patch, classId: 'druid' });
    assert.equal(calculate(druid).ac, 12 + dex);
    for (const classId of ['bard', 'warlock']) {
      assert.equal(calculate(druid).ac, calculate(build({ ...patch, classId })).ac);
    }
    assert.equal(calculate(build({ ...druid, shield: true })).ac, 14 + dex);
  }
});

test('saved druid armor bases do not affect AC or character readiness', () => {
  for (const druidArmor of ['', 12, 30]) {
    const abilities = { dex: 2, con: 1, wis: 3 };
    const druid = build({ classId: 'druid', extraCantrip: 'Shillelagh', weapon: 'shillelagh', shield: true, name: 'Willow', abilities, druidArmor, spells: ['Entangle', 'Goodberry', 'Detect Magic', 'Healing Word'] });
    const stats = calculate(druid);
    assert.equal(stats.ac, 16);
    assert.deepEqual(stats.missing, []);
  }
});

test('druid shields work with a one-handed attack and require a free hand', () => {
  for (const weapon of ['dagger', 'shillelagh', 'crossbow']) {
    const druid = build({ classId: 'druid', extraCantrip: 'Shillelagh', weapon, shield: true, abilities: { dex: 2 } });
    assert.equal(druid.weapon, weapon);
    assert.equal(druid.shield, weapon !== 'crossbow');
    assert.equal(calculate(druid).ac, weapon === 'crossbow' ? 14 : 16);
  }
});

test('rogue dual blades add table damage', () => {
  const rogue = build({ classId: 'rogue', weapon: 'dualblades', shield: true, abilities: { dex: 2 } });
  const stats = calculate(rogue);
  assert.equal(rogue.shield, false);
  assert.equal(stats.damage, '2d6 +2 +1d6');
});

test('Toll the Dead reports both damage dice and remains a save', () => {
  const cleric = build({ classId: 'cleric', extraCantrip: 'Toll the Dead', weapon: 'tollthedead', abilities: { wis: 3 } });
  const stats = calculate(cleric);
  assert.equal(stats.save, 'WIS save');
  assert.equal(stats.damage, '1d8 or 1d12');

  const rogue = build({ classId: 'rogue', humanOriginFeat: 'Magic Initiate (Cleric)', humanInitiateCantrips: ['Toll the Dead'], weapon: 'tollthedead' });
  assert.equal(calculate(rogue).damage, '(1d8 or 1d12) +1d6');
});

test('added attack cantrips report damage and the save for the current rules', () => {
  for (const [classId, weapon, cantrip, damage, save] of [
    ['cleric', 'sacredflame', 'Sacred Flame', '1d8', 'DEX save'],
    ['druid', 'createbonfire', 'Create Bonfire', '1d8', 'DEX save'],
    ['druid', 'poisonspray', 'Poison Spray', '1d12', ''],
    ['druid', 'thornwhip', 'Thorn Whip', '1d6', ''],
    ['wizard', 'rayoffrost', 'Ray of Frost', '1d8', ''],
    ['wizard', 'mindsliver', 'Mind Sliver', '1d6', 'INT save'],
  ]) {
    const learned = updateCharacter(build({ classId, abilities: { int: 2, wis: 3 } }), { extraCantrip: cantrip });
    assert.equal(learned.weapon, weapon);
    const stats = calculate(learned);
    assert.equal(stats.damage, damage);
    assert.equal(stats.save, save);
  }

  const druid = build({ classId: 'druid', edition: '5e', weapon: 'poisonspray', extraCantrip: 'Poison Spray' });
  assert.equal(calculate(druid).save, 'CON save');
  const fighter = build({
    humanOriginFeat: 'Magic Initiate (Wizard)',
    humanInitiateCastingAbility: 'int',
    humanInitiateCantrips: ['Ray of Frost'],
    abilities: { int: 3 },
    weapon: 'rayoffrost',
  });
  assert.equal(calculate(fighter).attack, 5);
});

test('Monk unarmored defense and Martial Arts use the 2024 rules', () => {
  const monk = build({ classId: 'monk', abilities: { dex: 3, wis: 2, con: 1 }, shield: true });
  assert.equal(monk.weapon, 'crossbow');
  assert.equal(monk.shield, false);
  assert.equal(calculate(monk).ac, 15);
  assert.equal(calculate(monk).hp, 9);
  assert.equal(calculate(monk).damage, '1d8 +3');
  assert.ok(!weaponsFor(monk).includes('greatsword'));
  for (const weapon of ['unarmedstrike', 'dagger', 'spear', 'quarterstaff', 'shortsword']) {
    const armed = build({ ...monk, weapon });
    assert.equal(armed.weapon, weapon);
    assert.equal(calculate(armed).ability, 'dex');
    assert.equal(calculate(armed).damage, '1d6 +3');
  }
  const strongMonk = build({ ...monk, weapon: 'unarmedstrike', abilities: { str: 3, dex: 1 } });
  assert.equal(calculate(strongMonk).ability, 'str');
  const levelTwo = calculate(build({ ...monk, level: 2 }));
  assert.equal(levelTwo.hp, 15);
  assert.equal(levelTwo.features.length, 5);
  assert.equal(calculate(monk).features.length, 2);
});

test('Sorcerer cantrip attacks cast with Charisma and Mage Armor uses Dexterity', () => {
  const sorcerer = build({ classId: 'sorcerer', abilities: { int: 1, cha: 3, dex: 2 }, mageArmor: true });
  assert.equal(calculate(sorcerer).ac, 15);
  assert.equal(sorcerer.cantrips.length, 4);
  for (const [weapon, damage] of [['sorcerousburst', '1d8'], ['shockinggrasp', '1d8']]) {
    const stats = calculate(build({ ...sorcerer, weapon }));
    assert.equal(stats.weapon.id, weapon);
    assert.equal(stats.attack, 5);
    assert.equal(stats.damage, damage);
  }
  const learned = updateCharacter(sorcerer, { cantrips: ['Fire Bolt', ...sorcerer.cantrips.slice(1)] });
  assert.equal(learned.weapon, 'firebolt');
  assert.equal(calculate(learned).attack, 5);
  assert.equal(calculate(learned).damage, '1d10');
});

test('persisted state handles corrupt values and spell limits safely', () => {
  const corrupt = normaliseCharacter({ classId: 'missing', ancestry: 'missing', name: 44, level: 99, abilities: { str: 999, dex: -999, con: 'oops' }, spells: ['Hex'], weapon: '__proto__' });
  assert.equal(corrupt.classId, 'fighter');
  assert.equal(corrupt.ancestry, 'human');
  assert.equal(corrupt.abilities.str, 3);
  assert.equal(corrupt.abilities.dex, -9);
  assert.equal(corrupt.abilities.con, 0);
  assert.equal(corrupt.name, '');
  assert.equal(corrupt.level, 1);
  assert.deepEqual(corrupt.spells, []);
  assert.ok(Number.isFinite(calculate(corrupt).hp));
  const bard = build({ classId: 'bard', spells: ['Detect Magic', 'Healing Word', 'Silent Image'] });
  assert.equal(bard.spells.length, 3);
  assert.equal(bard.spellSelections.length, 4);
});

test('all offered attacks calculate and class cantrips must be learned in each rules mode', () => {
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e', 'simplified']) for (const level of [1, 2]) {
    const character = build({ classId: characterClass.id, edition, level });
    for (const weapon of weaponsFor(character)) {
      assert.ok(WEAPONS[weapon]);
      const stats = calculate(build({ ...character, weapon }));
      assert.ok(Number.isFinite(stats.hp));
      assert.ok(Number.isFinite(stats.ac));
      assert.ok(Number.isFinite(stats.attack));
      assert.ok(!stats.damage.includes('undefined'));
      assert.ok(!stats.damage.includes('NaN'));
    }
    for (const { id: weapon, name } of attackCantripsFor(character)) {
      const base = build({
        ...character,
        cantrips: cantripsFor(character).filter(cantrip => cantrip !== name).slice(0, character.cantrips.length),
      });
      assert.equal(weaponsFor(base).includes(weapon), false);
      assert.equal(build({ ...base, weapon }).weapon, base.weapon);
      for (const learned of [
        build({ ...base, cantrips: [name, ...base.cantrips] }),
        ...(characterClass.extraCantripSlot === false ? [] : [build({ ...base, extraCantrip: name })]),
      ]) {
        assert.ok(weaponsFor(learned).includes(weapon));
        const equipped = build({ ...learned, weapon });
        assert.equal(equipped.weapon, weapon);
        assert.equal(calculate(equipped).ability, characterClass.casting);
        assert.ok(Number.isFinite(calculate(equipped).attack));
        const reloaded = normaliseCharacter(JSON.parse(JSON.stringify(equipped)));
        assert.equal(reloaded.weapon, weapon);
        const removed = build({ ...equipped, cantrips: base.cantrips, extraCantrip: '' });
        assert.equal(removed.weapon, base.weapon);
        assert.equal(weaponsFor(removed).includes(weapon), false);
      }
    }
  }
});
