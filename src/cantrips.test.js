import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, INITIATE_CLASSES, weaponsFor } from './data.js';
import { cantripsFor, cantripChoicesFor, defaultCantripsFor, elfCantripsFor, extraCantripChoicesFor, hasExtraCantripSlot } from './cantrips.js';
import { DEFAULT_CHARACTER, normaliseCharacter, calculate, initiateLists } from './model.js';
import { summariseSheet } from './sheet.js';

const build = patch => normaliseCharacter({ ...DEFAULT_CHARACTER, ...patch });
const wizardAttacks = ['True Strike', 'Toll the Dead', 'Fire Bolt', 'Create Bonfire', 'Poison Spray', 'Ray of Frost', 'Mind Sliver'];
const wizardOptions = ['Blade Ward', 'Friends', 'Shape Water', ...wizardAttacks];

test('old saves keep their cantrips and every class retains the table slot count', () => {
  for (const characterClass of CLASSES) {
    const character = build({ classId: characterClass.id });
    assert.deepEqual(character.cantrips, defaultCantripsFor(characterClass));
    assert.deepEqual(calculate(character).cantrips, character.cantrips);
  }
  for (const classId of ['bard', 'warlock']) {
    const migrated = build({ classId, cantrip: 'Minor Illusion' });
    assert.deepEqual(migrated.cantrips, ['Minor Illusion']);
  }
  assert.deepEqual(build({ classId: 'wizard' }).cantrips, ['Mage Hand', 'Minor Illusion']);
});

test('two independently selected cantrips survive saving and appear in the sheet', () => {
  const wizard = build({ classId: 'wizard', weapon: 'dagger', cantrips: ['Light', 'Mage Hand'] });
  const reloaded = normaliseCharacter(JSON.parse(JSON.stringify(wizard)));
  assert.deepEqual(reloaded.cantrips, ['Light', 'Mage Hand']);
  assert.equal(reloaded.cantrip, 'Light');
  assert.deepEqual(calculate(reloaded).cantrips, ['Light', 'Mage Hand']);
  const magic = summariseSheet(reloaded).find(section => section.id === 'magic').items;
  assert.deepEqual(magic.map(item => item.text), ['Light', 'Mage Hand']);
  assert.ok(magic.every(item => item.detail === 'Cantrip'));
});

test('invalid, duplicate and cross-class choices recover to distinct allowed cantrips', () => {
  const duplicate = build({ classId: 'wizard', cantrips: ['Light', 'Light', 'Shillelagh'] });
  assert.deepEqual(duplicate.cantrips, ['Light', 'Mage Hand']);
  const corrupt = build({ classId: 'cleric', cantrips: [null, {}, 7, 'Fire Bolt'] });
  assert.deepEqual(corrupt.cantrips, ['Guidance', 'Thaumaturgy']);
  const changedClass = normaliseCharacter({ ...build({ classId: 'wizard' }), classId: 'cleric' });
  assert.deepEqual(changedClass.cantrips, ['Guidance', 'Thaumaturgy']);
  assert.deepEqual(normaliseCharacter({ ...duplicate, classId: 'fighter' }).cantrips, []);
});

test('cantrip menus include each class’s supported attack cantrips in the appropriate editions', () => {
  const extras = {
    bard: ['Light', 'Prestidigitation', 'Blade Ward', 'Message'],
    cleric: ['Light', 'Mending'],
    sorcerer: ['Mage Hand', 'Mending', 'Message', 'Minor Illusion'],
    warlock: ['Prestidigitation'],
    wizard: ['Light', 'Prestidigitation', 'Blade Ward', 'Friends', 'Shape Water'],
  };
  const attacks = {
    bard: ['True Strike'],
    cleric: ['Toll the Dead', 'Sacred Flame'],
    druid: ['Shillelagh', 'Create Bonfire', 'Poison Spray', 'Thorn Whip'],
    sorcerer: ['True Strike', 'Fire Bolt', 'Shocking Grasp', 'Sorcerous Burst'],
    warlock: ['True Strike', 'Toll the Dead', 'Eldritch Blast'],
    wizard: wizardAttacks,
  };
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e', 'simplified']) {
    const extra = characterClass.id === 'druid' && edition !== '5e' ? ['Message'] : extras[characterClass.id] ?? [];
    const supportedAttacks = (attacks[characterClass.id] ?? []).filter(name => edition !== '5e' || name !== 'True Strike');
    const expected = [...new Set([...(characterClass.cantrips ?? []), ...extra, ...supportedAttacks])];
    const offered = cantripsFor({ classId: characterClass.id, edition });
    assert.deepEqual(offered, expected);
  }
  for (const [feat, classId] of INITIATE_CLASSES) for (const edition of ['5e', '5.5e', 'simplified']) {
    assert.deepEqual(initiateLists({ edition }, feat).cantrips, cantripsFor({ classId, edition }));
  }
  assert.deepEqual(cantripsFor({ classId: '__proto__', edition: '5.5e' }), []);
});

test('choices from the removed catalogue return to table defaults without losing valid choices', () => {
  assert.deepEqual(build({ classId: 'wizard', cantrips: ['Shillelagh', 'Message'] }).cantrips, ['Mage Hand', 'Minor Illusion']);
  assert.deepEqual(build({ classId: 'wizard', cantrips: ['Light', 'Booming Blade'] }).cantrips, ['Light', 'Mage Hand']);
  const revised = build({ classId: 'druid', cantrips: ['Message', 'Shape Water'] });
  assert.deepEqual(revised.cantrips, ['Message', 'Shape Water']);
  assert.deepEqual(normaliseCharacter({ ...revised, edition: '5e' }).cantrips, ['Shape Water', 'Guidance']);
});

test('every offered cantrip can occupy each class slot without changing other selections', t => {
  let count = 0;
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e']) {
    const original = build({ classId: characterClass.id, edition });
    const options = cantripsFor(original);
    assert.equal(new Set(options).size, options.length);
    for (let slot = 0; slot < original.cantrips.length; slot++) for (const cantrip of options) {
      if (original.cantrips.some((name, index) => index !== slot && name === cantrip)) continue;
      const requested = original.cantrips.map((name, index) => index === slot ? cantrip : name);
      const selected = normaliseCharacter({ ...original, cantrips: requested });
      assert.deepEqual(selected.cantrips, requested, `${characterClass.id}/${edition}/${slot}/${cantrip}`);
      assert.deepEqual(calculate(selected).cantrips, requested);
      const sections = summariseSheet(selected);
      for (const name of requested) {
        assert.ok(sections.some(section => section.items.some(item => item.text === name)) || (calculate(selected).weapon.spell && calculate(selected).weapon.name === name));
      }
      count++;
    }
  }
  t.diagnostic(`Verified ${count} class/edition/slot/cantrip selections.`);
});

test('the smaller choices still merge shared elf cantrips on the sheet', () => {
  const elf = build({ classId: 'wizard', ancestry: 'elf', weapon: 'firebolt', cantrips: ['Light', 'Mage Hand'], extraCantrip: 'Fire Bolt', elfCantrip: ' light ' });
  const sections = summariseSheet(elf);
  const magic = sections.find(section => section.id === 'magic').items;
  assert.deepEqual(magic.map(item => [item.text, item.detail]), [['Light', 'Elf cantrip'], ['Mage Hand', 'Cantrip']]);
  assert.equal(sections.find(section => section.id === 'equipment').items.filter(item => item.text === 'Fire Bolt').length, 1);
});

test('elf choices use the wizard list and exclude selected class cantrips', () => {
  const fighter = build({ ancestry: 'elf' });
  assert.deepEqual(elfCantripsFor(fighter), ['Mage Hand', 'Minor Illusion', 'Light', 'Prestidigitation', ...wizardOptions]);
  const wizard = build({ ancestry: 'elf', classId: 'wizard' });
  assert.deepEqual(elfCantripsFor(wizard), ['Light', 'Prestidigitation', ...wizardOptions]);
  const cleric = build({ ancestry: 'elf', classId: 'cleric', cantrips: ['Guidance', 'Light'] });
  assert.deepEqual(elfCantripsFor(cleric), ['Mage Hand', 'Minor Illusion', 'Prestidigitation', ...wizardOptions]);
  assert.deepEqual(elfCantripsFor({ ...wizard, cantrips: ['  mage   hand ', 'MINOR ILLUSION'] }), ['Light', 'Prestidigitation', ...wizardOptions]);
});

test('class choices exclude the selected elf cantrip and other class slots', () => {
  const elf = build({ ancestry: 'elf', classId: 'wizard', elfCantrip: ' light ' });
  assert.deepEqual(cantripChoicesFor(elf, 0), ['Mage Hand', 'Prestidigitation', ...wizardOptions]);
  assert.deepEqual(cantripChoicesFor(elf, 1), ['Minor Illusion', 'Prestidigitation', ...wizardOptions]);
  const otherAncestry = build({ ancestry: 'human', classId: 'wizard', elfCantrip: 'Light' });
  assert.deepEqual(cantripChoicesFor(otherAncestry, 0), ['Mage Hand', 'Light', 'Prestidigitation', ...wizardOptions]);
});

test('an elf dropdown choice persists and completes the ancestry selection', () => {
  const elf = build({ ancestry: 'elf', classId: 'wizard', elfCantrip: 'Light' });
  const reloaded = normaliseCharacter(JSON.parse(JSON.stringify(elf)));
  assert.equal(reloaded.elfCantrip, 'Light');
  assert.deepEqual(reloaded.cantrips, ['Mage Hand', 'Minor Illusion']);
  assert.ok(!calculate(reloaded).missing.includes('Choose your extra elf cantrip'));
  const magic = summariseSheet(reloaded).find(section => section.id === 'magic').items;
  assert.equal(magic.filter(item => item.text === 'Light').length, 1);
  assert.equal(magic.find(item => item.text === 'Light').detail, 'Elf cantrip');
  const legacy = build({ ancestry: 'elf', elfCantrip: 'Dancing Lights' });
  assert.equal(normaliseCharacter(JSON.parse(JSON.stringify(legacy))).elfCantrip, 'Dancing Lights');
});

test('a class has an extra cantrip slot whenever an unused choice remains', () => {
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e']) {
    const base = build({ classId: characterClass.id, edition });
    const extraCantrip = extraCantripChoicesFor(base)[0] ?? '';
    const learned = normaliseCharacter({ ...base, extraCantrip });
    for (const weapon of weaponsFor(learned)) {
      const character = normaliseCharacter({ ...learned, weapon });
      const extraSlot = Boolean(extraCantrip);
      assert.equal(hasExtraCantripSlot(character), extraSlot);
      assert.equal(calculate(character).cantrips.length, base.cantrips.length + (extraSlot ? 1 : 0));
      assert.equal(calculate(character).missing.includes('Choose your extra cantrip'), false);
    }
  }
});

test('an extra class cantrip stays selected when equipped as the attack', () => {
  const wizard = build({ classId: 'wizard', weapon: 'dagger', extraCantrip: 'True Strike' });
  const reloaded = normaliseCharacter(JSON.parse(JSON.stringify(wizard)));
  assert.deepEqual(calculate(reloaded).cantrips, ['Mage Hand', 'Minor Illusion', 'True Strike']);
  const attack = normaliseCharacter({ ...reloaded, weapon: 'truestrike' });
  assert.equal(attack.weapon, 'truestrike');
  assert.equal(attack.extraCantrip, 'True Strike');
  assert.deepEqual(calculate(attack).cantrips, calculate(reloaded).cantrips);
  const restored = normaliseCharacter({ ...attack, weapon: 'crossbow' });
  assert.deepEqual(calculate(restored).cantrips, calculate(reloaded).cantrips);
  const magic = summariseSheet(restored).find(section => section.id === 'magic').items;
  assert.equal(magic.filter(item => item.text === 'True Strike').length, 1);
  assert.equal(magic.find(item => item.text === 'True Strike').detail, 'Cantrip');
});

test('extra cantrip choices use the same class list and exclude existing and elf choices', () => {
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e']) {
    const unselected = { classId: characterClass.id, edition, cantrips: [] };
    assert.deepEqual(extraCantripChoicesFor(unselected), characterClass.id === 'sorcerer' ? [] : cantripsFor(unselected));
  }
  const wizard = build({ classId: 'wizard', weapon: 'dagger', ancestry: 'elf', elfCantrip: ' light ' });
  assert.deepEqual(extraCantripChoicesFor(wizard), ['Prestidigitation', ...wizardOptions]);
  assert.deepEqual(extraCantripChoicesFor({ ...wizard, ancestry: 'human' }), ['Light', 'Prestidigitation', ...wizardOptions]);
  const druid = build({ classId: 'druid', weapon: 'dagger', extraCantrip: 'Message' });
  assert.deepEqual(extraCantripChoicesFor(druid), ['Message', 'Shillelagh', 'Create Bonfire', 'Poison Spray', 'Thorn Whip']);
  assert.deepEqual(calculate(druid).cantrips, ['Guidance', 'Shape Water', 'Message']);
  assert.equal(build({ ...druid, extraCantrip: 'Fire Bolt' }).extraCantrip, '');
  assert.equal(build({ ...druid, extraCantrip: 'Shillelagh' }).extraCantrip, 'Shillelagh');
  assert.equal(build({ ...wizard, extraCantrip: 'Mage Hand' }).extraCantrip, '');
  assert.equal(build({ ...wizard, extraCantrip: 'Light' }).extraCantrip, '');
  assert.equal(build({ ...wizard, extraCantrip: {} }).extraCantrip, '');
  assert.deepEqual(extraCantripChoicesFor({ classId: 'missing' }), []);
});

test('classes without a class cantrip list do not require an extra class cantrip', () => {
  const character = build({ classId: 'fighter', ancestry: 'elf', elfCantrip: 'Fire Bolt', weapon: 'firebolt' });
  assert.equal(character.weapon, 'firebolt');
  assert.deepEqual(extraCantripChoicesFor(character), []);
  assert.equal(hasExtraCantripSlot(character), false);
  assert.ok(!calculate(character).missing.includes('Choose your extra cantrip'));
});

test('an active extra cantrip is excluded from the other cantrip dropdowns', () => {
  const wizard = build({ classId: 'wizard', weapon: 'dagger', cantrips: ['Fire Bolt', 'Mage Hand'], extraCantrip: 'Light' });
  assert.ok(!cantripChoicesFor(wizard, 0).includes('Light'));
  assert.ok(!cantripChoicesFor(wizard, 1).includes('Light'));
  assert.ok(!elfCantripsFor(wizard).includes('Light'));
  const attack = normaliseCharacter({ ...wizard, weapon: 'firebolt' });
  assert.equal(attack.weapon, 'firebolt');
  assert.deepEqual(cantripChoicesFor(attack, 0), cantripChoicesFor(wizard, 0));
  assert.deepEqual(elfCantripsFor(attack), elfCantripsFor(wizard));
});

test('an empty extra cantrip still needs choosing when a base cantrip is equipped', () => {
  const wizard = build({ classId: 'wizard', weapon: 'dagger', cantrips: ['Fire Bolt', 'Mage Hand'] });
  assert.equal(wizard.extraCantrip, '');
  assert.ok(calculate(wizard).missing.includes('Choose your extra cantrip'));
  assert.ok(calculate(build({ ...wizard, weapon: 'firebolt' })).missing.includes('Choose your extra cantrip'));
  const chosen = build({ ...wizard, extraCantrip: 'Light' });
  assert.ok(!calculate(chosen).missing.includes('Choose your extra cantrip'));
  assert.ok(calculate(build({ ...chosen, extraCantrip: '' })).missing.includes('Choose your extra cantrip'));
});

test('elf wizards always have a distinct third class cantrip', () => {
  for (const edition of ['5e', '5.5e']) for (const weapon of ['dagger', 'crossbow']) {
    const choices = cantripsFor({ classId: 'wizard', edition });
    for (const first of choices) for (const second of choices.filter(name => name !== first))
    for (const elfCantrip of choices.filter(name => name !== first && name !== second)) {
      const wizard = build({ classId: 'wizard', ancestry: 'elf', edition, weapon, cantrips: [first, second], elfCantrip });
      assert.equal(hasExtraCantripSlot(wizard), true);
      const available = extraCantripChoicesFor(wizard);
      assert.equal(available.length, choices.length - 3);
      const selected = normaliseCharacter({ ...wizard, extraCantrip: available[0] });
      assert.equal(calculate(selected).cantrips.length, 3);
      assert.equal(new Set([...calculate(selected).cantrips, selected.elfCantrip]).size, 4);
      for (const weapon of weaponsFor(selected)) {
        const equipped = normaliseCharacter({ ...selected, weapon });
        assert.equal(equipped.weapon, weapon);
        assert.deepEqual(calculate(equipped).cantrips, calculate(selected).cantrips);
      }
    }
  }
});
