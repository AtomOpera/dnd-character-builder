import test from 'node:test';
import assert from 'node:assert/strict';
import { ABILITIES, ANCESTRIES, CLASSES, METAMAGIC_OPTIONS, ORIGIN_FEATS, RULES_MODES, STYLES, WEAPONS } from './data.js';
import { cantripsFor } from './cantrips.js';
import { referenceUrlFor, summaryFor } from './help.js';

const assertSummary = (name, edition) => {
  const summary = summaryFor(name, edition);
  assert.ok(summary?.trim().length > 10, `${edition}: ${name}`);
  assert.doesNotMatch(summary, /no saved rules summary|undefined|NaN/, `${edition}: ${name}`);
};

test('every supported selected option has a local summary in each rules mode', () => {
  for (const edition of Object.keys(RULES_MODES)) {
    const names = new Set([
      edition, 'Rules', 'Simplified rules', 'Level 1', 'Level 2',
      ...ABILITIES.map(item => item.name),
      ...ANCESTRIES.flatMap(item => [item.name, ...(item.lineages ?? []).map(lineage => lineage.name)]),
      ...CLASSES.map(item => item.name),
      ...ORIGIN_FEATS, ...METAMAGIC_OPTIONS,
      ...STYLES.flatMap(item => [item.name, `${item.name} fighting style`]),
      ...Object.values(WEAPONS).map(item => `${item.name}${item.twoHanded ? ' (two-handed)' : ''}`),
    ]);
    for (const characterClass of CLASSES) {
      cantripsFor({ classId: characterClass.id, edition }).forEach(name => names.add(name));
      (characterClass.spells ?? []).forEach(name => names.add(name));
    }
    for (const ancestry of ANCESTRIES) {
      (ancestry.cantrips ?? []).forEach(name => names.add(name));
      for (const lineage of ancestry.lineages ?? []) {
        [...(lineage.cantrips ?? []), ...(lineage.spells ?? [])].forEach(name => names.add(name));
      }
    }
    for (const name of names) assertSummary(name, edition);
  }
});

test('quick summaries cover the chosen examples and keep edition differences clear', () => {
  assert.match(summaryFor('Mage Hand'), /spectral hand.*30 ft/);
  assert.match(summaryFor('Dueling fighting style'), /2.*damage.*one hand/);
  assert.match(summaryFor('Longsword'), /1d8/);
  assert.match(summaryFor('Greatsword (two-handed)'), /2d6.*two hands/);
  assert.match(summaryFor('True Strike', '5e'), /advantage/);
  assert.match(summaryFor('True Strike', '5.5e'), /spellcasting ability/);
  assert.equal(summaryFor('True Strike', 'simplified'), summaryFor('True Strike', '5.5e'));
  assert.match(summaryFor('Custom magic from my DM'), /custom choice.*Read more/);
});

test('Read more searches use the active rules edition and safely encode the topic', () => {
  for (const [edition, expected] of [['5e', '5e'], ['5.5e', '5.5'], ['simplified', '5.5']]) {
    const url = new URL(referenceUrlFor('Mage Hand', edition));
    assert.equal(url.origin, 'https://www.google.com');
    assert.equal(url.pathname, '/search');
    assert.equal(url.searchParams.get('q'), `dnd ${expected} mage hand`);
  }
  const topic = ' Custom spell & feat #1? ';
  const url = new URL(referenceUrlFor(topic, '5.5e'));
  assert.equal(url.searchParams.get('q'), 'dnd 5.5 custom spell & feat #1?');
  assert.equal(url.hash, '');
  assert.equal([...url.searchParams].length, 1);
});
