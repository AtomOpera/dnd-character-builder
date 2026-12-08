import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from './data.js';
import { cantripsFor, cantripChoicesFor, defaultCantripsFor, elfCantripsFor } from './cantrips.js';
import { DEFAULT_CHARACTER, normaliseCharacter, calculate } from './model.js';
import { summariseSheet } from './sheet.js';

const build = patch => normaliseCharacter({ ...DEFAULT_CHARACTER, ...patch });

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
  const duplicate = build({ classId: 'wizard', cantrips: ['Light', 'Light', 'Fire Bolt'] });
  assert.deepEqual(duplicate.cantrips, ['Light', 'Mage Hand']);
  const corrupt = build({ classId: 'cleric', cantrips: [null, {}, 7, 'Fire Bolt'] });
  assert.deepEqual(corrupt.cantrips, ['Guidance', 'Thaumaturgy']);
  const changedClass = normaliseCharacter({ ...build({ classId: 'wizard' }), classId: 'cleric' });
  assert.deepEqual(changedClass.cantrips, ['Guidance', 'Thaumaturgy']);
  assert.deepEqual(normaliseCharacter({ ...duplicate, classId: 'fighter' }).cantrips, []);
});

test('cantrip menus contain only the original lists and a single utility alternative', () => {
  const extras = { bard: 'Light', cleric: 'Light', warlock: 'Prestidigitation', wizard: 'Light' };
  for (const characterClass of CLASSES) for (const edition of ['5e', '5.5e']) {
    const extra = characterClass.id === 'druid' && edition === '5.5e' ? 'Message' : extras[characterClass.id];
    const expected = [...(characterClass.cantrips ?? []), ...(extra ? [extra] : [])];
    const offered = cantripsFor({ classId: characterClass.id, edition });
    assert.deepEqual(offered, expected);
    assert.ok(offered.length <= 3);
  }
  assert.deepEqual(cantripsFor({ classId: '__proto__', edition: '5.5e' }), []);
});

test('choices from the removed catalogue return to table defaults without losing valid choices', () => {
  assert.deepEqual(build({ classId: 'wizard', cantrips: ['Fire Bolt', 'Message'] }).cantrips, ['Mage Hand', 'Minor Illusion']);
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
  const elf = build({ classId: 'wizard', ancestry: 'elf', weapon: 'firebolt', cantrips: ['Light', 'Mage Hand'], elfCantrip: ' light ' });
  const sections = summariseSheet(elf);
  const magic = sections.find(section => section.id === 'magic').items;
  assert.deepEqual(magic.map(item => [item.text, item.detail]), [['Light', 'Elf cantrip'], ['Mage Hand', 'Cantrip']]);
  assert.equal(sections.find(section => section.id === 'equipment').items.filter(item => item.text === 'Fire Bolt').length, 1);
});

test('elf choices use the small wizard list and exclude selected class cantrips', () => {
  const fighter = build({ ancestry: 'elf' });
  assert.deepEqual(elfCantripsFor(fighter), ['Mage Hand', 'Minor Illusion', 'Light']);
  const wizard = build({ ancestry: 'elf', classId: 'wizard' });
  assert.deepEqual(elfCantripsFor(wizard), ['Light']);
  const cleric = build({ ancestry: 'elf', classId: 'cleric', cantrips: ['Guidance', 'Light'] });
  assert.deepEqual(elfCantripsFor(cleric), ['Mage Hand', 'Minor Illusion']);
  assert.deepEqual(elfCantripsFor({ ...wizard, cantrips: ['  mage   hand ', 'MINOR ILLUSION'] }), ['Light']);
});

test('class choices exclude the selected elf cantrip and other class slots', () => {
  const elf = build({ ancestry: 'elf', classId: 'wizard', elfCantrip: ' light ' });
  assert.deepEqual(cantripChoicesFor(elf, 0), ['Mage Hand']);
  assert.deepEqual(cantripChoicesFor(elf, 1), ['Minor Illusion']);
  const otherAncestry = build({ ancestry: 'human', classId: 'wizard', elfCantrip: 'Light' });
  assert.deepEqual(cantripChoicesFor(otherAncestry, 0), ['Mage Hand', 'Light']);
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
