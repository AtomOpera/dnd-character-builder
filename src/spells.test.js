import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from './data.js';
import { normaliseCharacter, calculate } from './model.js';
import { spellChoicesFor } from './spells.js';
import { summariseSheet } from './sheet.js';

const build = patch => normaliseCharacter(patch);

test('each class has the requested number of spell selectors', () => {
  const counts = { wizard: 6, warlock: 2, bard: 4, cleric: 4, druid: 4, sorcerer: 2 };
  for (const characterClass of CLASSES) {
    const character = build({ classId: characterClass.id });
    assert.equal(character.spellSelections.length, counts[characterClass.id] ?? 0);
    assert.ok(character.spellSelections.every(name => name === ''));
    assert.deepEqual(character.spells, []);
  }
});

test('old checkbox selections migrate without adding spells', () => {
  const wizard = build({ classId: 'wizard', spells: ['Shield', 'Hex', 'Shield', 'False Life'] });
  assert.deepEqual(wizard.spellSelections, ['Shield', 'False Life', '', '', '', '']);
  assert.deepEqual(wizard.spells, ['Shield', 'False Life']);
  const warlock = build({ classId: 'warlock', spells: ['Hex', 'Detect Magic', 'Hellish Rebuke'] });
  assert.deepEqual(warlock.spellSelections, ['Hex', 'Detect Magic']);
});

test('independent spell positions persist and clearing one does not move another', () => {
  const wizard = build({ classId: 'wizard', spellSelections: ['', '', '', '', '', 'Shield'] });
  assert.deepEqual(wizard.spells, ['Shield']);
  const reloaded = build(JSON.parse(JSON.stringify(wizard)));
  assert.deepEqual(reloaded.spellSelections, wizard.spellSelections);
  const changed = build({ ...reloaded, spellSelections: ['False Life', '', '', '', '', 'Shield'] });
  const cleared = build({ ...changed, spellSelections: ['', '', '', '', '', 'Shield'] });
  assert.deepEqual(cleared.spellSelections, wizard.spellSelections);
  assert.deepEqual(cleared.spells, ['Shield']);
});

test('spell menus hide other selections and invalid or duplicate saves become empty', () => {
  const warlock = build({ classId: 'warlock', spellSelections: ['Hex', 'Detect Magic'] });
  assert.deepEqual(spellChoicesFor(warlock, 0), ['Armor of Agathys', 'Hex', 'Hellish Rebuke']);
  assert.deepEqual(spellChoicesFor(warlock, 1), ['Armor of Agathys', 'Detect Magic', 'Hellish Rebuke']);
  assert.deepEqual(build({ classId: 'wizard', spellSelections: ['Shield', 'Shield', 'Hex', null] }).spellSelections, ['Shield', '', '', '', '', '']);
  assert.deepEqual(build({ ...warlock, classId: 'fighter' }).spellSelections, []);
});

test('selector choices retain spell effects, readiness, and shared Mage Armor behavior', () => {
  const wizard = build({ classId: 'wizard', spellSelections: ['Detect Magic', 'False Life', 'Find Familiar', 'Mage Armor', 'Shield', 'Silent Image'], mageArmor: true });
  assert.ok(!calculate(wizard).missing.some(message => message.includes('more spell')));
  const magic = summariseSheet(wizard).find(section => section.id === 'magic').items;
  assert.equal(magic.filter(item => item.text === 'Mage Armor').length, 1);
  assert.equal(magic.find(item => item.text === 'Mage Armor').detail, 'Active');
  assert.equal(magic.find(item => item.text === 'False Life').detail, '2d4 + 4');
  const cleric = build({ classId: 'cleric', spellSelections: ['Healing Word'] });
  assert.equal(summariseSheet(cleric).find(section => section.id === 'magic').items.find(item => item.text === 'Healing Word').detail, '2d4 + WIS');
});

test('spell counters follow the class and level', () => {
  const counts = { wizard: [2, 3], warlock: [1, 2], bard: [2, 2], cleric: [2, 2], druid: [2, 2], sorcerer: [2, 3] };
  for (const characterClass of CLASSES) for (const level of [1, 2]) {
    const character = build({ classId: characterClass.id, level });
    assert.deepEqual(character.spellChecks, Array(counts[characterClass.id]?.[level - 1] ?? 0).fill(false));
  }
  assert.equal(build({ classId: 'wizard' }).spellSelections.length, 6);
  assert.equal(build({ classId: 'cleric' }).spellSelections.length, 4);
});

test('Sorcerer spell selections expand at level 2 and Metamagic saves two distinct choices', () => {
  const levelOne = build({ classId: 'sorcerer', spells: ['Burning Hands', 'Shield'], extraCantrip: 'Fire Bolt' });
  assert.equal(levelOne.extraCantrip, '');
  assert.deepEqual(levelOne.spellSelections, ['Burning Hands', 'Shield']);
  const levelTwo = build({ ...levelOne, level: 2 });
  assert.deepEqual(levelTwo.spellSelections, ['Burning Hands', 'Shield', '', '']);
  assert.ok(calculate(levelTwo).missing.includes('Choose 2 more spells'));
  assert.ok(calculate(levelTwo).missing.includes('Choose two Metamagic options'));
  const duplicate = build({ ...levelTwo, metamagic: ['Subtle Spell', 'Subtle Spell'] });
  assert.deepEqual(duplicate.metamagic, ['Subtle Spell', '']);
  const selected = build({
    ...levelTwo,
    spellSelections: ['Burning Hands', 'Shield', 'Mage Armor', 'Magic Missile'],
    metamagic: ['Subtle Spell', 'Quickened Spell'],
  });
  const saved = build(JSON.parse(JSON.stringify(selected)));
  assert.deepEqual(saved, selected);
  const traits = summariseSheet(saved).find(section => section.id === 'traits').items;
  assert.ok(traits.some(item => item.text === 'Innate Sorcery'));
  assert.ok(traits.some(item => item.text.startsWith('Font of Magic')));
  assert.equal(traits.find(item => item.text === 'Metamagic').detail, 'Subtle Spell · Quickened Spell');
  assert.equal(build({ ...saved, level: 1 }).spellSelections.length, 2);
});

test('checked spell boxes persist in position separately from selected spells and stats', () => {
  const wizard = build({
    classId: 'wizard',
    level: 2,
    spells: ['Detect Magic', 'False Life', 'Find Familiar', 'Mage Armor', 'Shield', 'Silent Image'],
    spellChecks: [true, false, true],
  });
  const reloaded = build(JSON.parse(JSON.stringify(wizard)));
  assert.deepEqual(reloaded.spellChecks, [true, false, true]);
  assert.equal(reloaded.spellChecks.filter(Boolean).length, 2);
  const changed = build({ ...reloaded, spellChecks: [false, false, true] });
  assert.equal(changed.spellChecks.filter(Boolean).length, 1);
  assert.deepEqual(changed.spells, wizard.spells);
  assert.deepEqual(calculate(changed), calculate(wizard));
});

test('spell counter saves reject invalid checks and trim excess boxes', () => {
  for (const spellChecks of [null, 'true', 1, { 0: true }]) {
    assert.deepEqual(build({ classId: 'wizard', spellChecks }).spellChecks, [false, false]);
  }
  assert.deepEqual(build({ classId: 'wizard', spellChecks: [true, 'true', true] }).spellChecks, [true, false]);
  assert.deepEqual(build({ classId: 'warlock', spellChecks: [true, true] }).spellChecks, [true]);
  assert.deepEqual(build({ classId: 'cleric', spellChecks: [false, true, true] }).spellChecks, [false, true]);
  assert.deepEqual(build({ classId: 'fighter', spellChecks: [true, true] }).spellChecks, []);
});

test('Wizard Arcane Recovery appears under Traits & Features at both levels', () => {
  for (const level of [1, 2]) {
    const traits = summariseSheet(build({ classId: 'wizard', level })).find(section => section.id === 'traits');
    assert.ok(traits.items.some(({ text }) => text === 'Arcane Recovery. Regain one expended spell slot after a short rest.'));
  }
});

test('saved Magic Initiate spells remain selected without adding class spell slots', () => {
  for (const [classId, expectedChecks] of [['cleric', [true, false]], ['fighter', []]]) {
    const saved = build({
      classId, edition: '5.5e', spellChecks: [true, false],
      originFeat: 'Magic Initiate (Druid)', initiateSpell: 'Entangle',
      humanOriginFeat: 'Magic Initiate (Wizard)', humanInitiateSpell: 'Shield',
      initiateSpellChecks: { originFeat: true, humanOriginFeat: true },
    });
    assert.deepEqual(saved.spellChecks, expectedChecks);
    assert.equal(saved.initiateSpell, 'Entangle');
    assert.equal(saved.humanInitiateSpell, 'Shield');
    assert.equal(Object.hasOwn(saved, 'initiateSpellChecks'), false);
  }
});
