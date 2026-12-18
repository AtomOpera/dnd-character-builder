import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, WEAPONS, weaponsFor } from './data.js';
import { DEFAULT_CHARACTER, normaliseCharacter, calculate } from './model.js';

const build = patch => normaliseCharacter({ ...DEFAULT_CHARACTER, ...patch });

test('every class starts with six zero modifiers and saved allocations are preserved', () => {
  const abilities = { str: 0, dex: 3, con: 3, int: 0, wis: 1, cha: -1 };
  for (const { id: classId } of CLASSES) {
    const fresh = normaliseCharacter({ classId });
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
    const saved = normaliseCharacter({ classId: 'wizard', edition, weapon: 'truestrike' });
    assert.equal(saved.edition, edition);
    assert.equal(saved.weapon, edition === '5e' ? 'dagger' : 'truestrike');
  }
});

test('fighter starting stats include shield and one-handed style', () => {
  const stats = calculate(build());
  assert.equal(stats.hp, 10);
  assert.equal(stats.ac, 15);
  assert.equal(stats.attack, 2);
  assert.equal(stats.damage, '1d8 +2');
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
      assert.equal(calculate(build({ ...character, edition: 'simplified' })).hp, baseHp);
    }

    const dwarf = build({ ...humanFeat, ancestry: 'dwarf' });
    assert.equal(calculate(dwarf).hp, baseHp + level);
    assert.equal(calculate(build({ ...dwarf, originFeat: 'Tough' })).hp, baseHp + 3 * level);
  }

  const lowConstitution = build({ classId: 'wizard', edition: '5.5e', abilities: { con: -9 } });
  assert.equal(calculate(lowConstitution).hp, 1);
  assert.equal(calculate(build({ ...lowConstitution, originFeat: 'Tough' })).hp, 3);
});

test('class and edition changes remove incompatible weapons and spells', () => {
  const wizard = build({ classId: 'wizard', weapon: 'truestrike', spells: ['Shield', 'Hex', 'Shield'] });
  assert.deepEqual(wizard.spells, ['Shield']);
  assert.equal(wizard.shield, false);
  assert.equal(build({ ...wizard, edition: '5e' }).weapon, 'dagger');
  const fighter = normaliseCharacter({ ...wizard, classId: 'fighter' });
  assert.equal(fighter.weapon, 'longsword');
  assert.deepEqual(fighter.spells, []);
});

test('wizard spell attacks use INT, Mage Armor changes AC', () => {
  const wizard = build({ classId: 'wizard', weapon: 'truestrike', mageArmor: true, abilities: { str: -1, dex: 1, con: 1, int: 3, wis: 1, cha: 1 } });
  const stats = calculate(wizard);
  assert.equal(stats.ac, 14);
  assert.equal(stats.attack, 5);
  assert.equal(stats.damage, '1d8 +3');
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
    const druid = build({ classId: 'druid', weapon: 'shillelagh', name: 'Willow', abilities, druidArmor, spells: ['Entangle', 'Goodberry', 'Detect Magic', 'Healing Word'] });
    const stats = calculate(druid);
    assert.equal(stats.ac, 16);
    assert.deepEqual(stats.missing, []);
  }
});

test('druid shields work with a one-handed attack and require a free hand', () => {
  for (const weapon of ['dagger', 'shillelagh', 'crossbow']) {
    const druid = build({ classId: 'druid', weapon, shield: true, abilities: { dex: 2 } });
    assert.equal(druid.shield, weapon !== 'crossbow');
    assert.equal(calculate(druid).ac, weapon === 'crossbow' ? 14 : 16);
  }
});

test('rogue dual blades add table damage', () => {
  const rogue = build({ classId: 'rogue', weapon: 'dualblades', shield: true, abilities: { dex: 2 } });
  const stats = calculate(rogue);
  assert.equal(rogue.shield, false);
  assert.equal(stats.damage, '2d6 +2 + 1d6');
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

test('all offered attacks across classes, editions and levels calculate', () => {
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e']) for (const level of [1, 2]) {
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
  }
});
