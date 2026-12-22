import test from 'node:test';
import assert from 'node:assert/strict';
import { ANCESTRIES, CLASSES, METAMAGIC_INFO, METAMAGIC_OPTIONS, ORIGIN_FEATS, ORIGIN_FEAT_INFO, RULES_MODES, STYLES, WEAPONS, weaponsFor } from './data.js';
import { DEFAULT_CHARACTER, normaliseCharacter, updateCharacter, calculate, canShield, hasStyle } from './model.js';
import { spellCountFor } from './spells.js';
import { summariseSheet } from './sheet.js';

const build = patch => normaliseCharacter({ ...DEFAULT_CHARACTER, ...patch });
const key = value => value.trim().replace(/\s+/g, ' ').toLowerCase();
const itemsFor = (sections, id) => sections.find(section => section.id === id)?.items ?? [];
const allItems = sections => sections.flatMap(section => section.items);
const textFor = sections => allItems(sections).map(item => `${item.text} ${item.detail ?? ''}`).join('\n');

test('2024 Darkvision is present once at the correct range for every ancestry and lineage', () => {
  const ranges = { aasimar: 60, dragonborn: 60, dwarf: 120, elf: 60, gnome: 60, orc: 120, tiefling: 60 };
  for (const ancestry of ANCESTRIES) for (const edition of Object.keys(RULES_MODES))
  for (const ancestryLineage of ['', ...(ancestry.lineages ?? []).map(({ id }) => id)]) {
    const character = build({ ancestry: ancestry.id, ancestryLineage, edition });
    const entries = itemsFor(summariseSheet(character), 'traits').filter(item => item.text.startsWith('Darkvision'));
    assert.deepEqual(entries.map(item => item.text), ranges[ancestry.id] ? [`Darkvision (${ranges[ancestry.id]} ft.)`] : [], `${ancestry.id}/${ancestryLineage}/${edition}`);
    if (entries.length) {
      assert.equal(entries[0].source, ancestry.name);
      assert.match(entries[0].info, /dim light as bright light/);
      assert.match(entries[0].info, new RegExp(`${ranges[ancestry.id]} ft`));
    }
  }

  for (const level of [1, 2]) {
    const dwarf = build({ ancestry: 'dwarf', level });
    const human = build({ ...dwarf, ancestry: 'human', humanOriginFeat: '' });
    assert.equal(calculate(dwarf).hp, calculate(human).hp + level);
    assert.equal(itemsFor(summariseSheet(dwarf), 'traits').filter(item => item.text === '+1 HP per level').length, 1);
  }
});

test('every displayed trait and class feature supplies a useful info description', () => {
  for (const ancestry of ANCESTRIES) for (const characterClass of CLASSES)
  for (const edition of Object.keys(RULES_MODES)) for (const level of [1, 2])
  for (const ancestryLineage of ['', ...(ancestry.lineages ?? []).map(({ id }) => id)]) {
    const character = build({ ancestry: ancestry.id, classId: characterClass.id, ancestryLineage, edition, level });
    for (const item of itemsFor(summariseSheet(character), 'traits')) {
      assert.ok(typeof item.info === 'string' && item.info.trim().length > 20, `${ancestry.id}/${characterClass.id}/${ancestryLineage}/${edition}/${level}: ${item.text}`);
    }
  }
  for (const characterClass of CLASSES) for (const feature of characterClass.features) {
    assert.ok(feature.info?.trim(), `${characterClass.id}: ${feature.text}`);
  }
});

test('all selectable feats and Metamagic options have matching help, including both Human feat slots', () => {
  assert.deepEqual(Object.keys(ORIGIN_FEAT_INFO), ORIGIN_FEATS);
  assert.deepEqual(Object.keys(METAMAGIC_INFO), METAMAGIC_OPTIONS);
  for (const name of METAMAGIC_OPTIONS) assert.match(METAMAGIC_INFO[name], /Sorcery Point/);
  for (const name of ORIGIN_FEATS) for (const slot of ['originFeat', 'humanOriginFeat']) {
    const character = build({ ancestry: 'human', edition: '5.5e', [slot]: name });
    const item = itemsFor(summariseSheet(character), 'traits').find(item => item.id === slot);
    assert.equal(item?.info, ORIGIN_FEAT_INFO[name], `${slot}: ${name}`);
    assert.ok(item.info.trim().length > 20);
  }
});

test('the new PHB ancestries show their traits and save a valid lineage', () => {
  for (const [ancestry, lineage, trait, expected] of [
    ['aasimar', '', 'Healing Hands', 'Celestial Resistance'],
    ['dragonborn', 'silver', 'Breath Weapon', 'cold resistance'],
    ['gnome', 'rock', 'Gnomish Cunning', 'Rock Gnome'],
    ['goliath', 'stone', 'Powerful Build', 'Stone’s Endurance'],
    ['orc', '', 'Relentless Endurance', 'Adrenaline Rush'],
    ['tiefling', 'abyssal', 'Darkvision', 'Poison resistance'],
  ]) {
    const character = build({ ancestry, ancestryLineage: lineage });
    const saved = normaliseCharacter(JSON.parse(JSON.stringify(character)));
    assert.equal(saved.ancestry, ancestry);
    assert.equal(saved.ancestryLineage, lineage);
    const text = textFor(summariseSheet(saved));
    assert.ok(text.includes(trait));
    assert.ok(text.includes(expected));
  }

  const dragonborn = build({ ancestry: 'dragonborn', ancestryLineage: 'abyssal' });
  assert.equal(dragonborn.ancestryLineage, '');
  assert.ok(calculate(dragonborn).missing.includes('Choose your draconic ancestry'));
});

test('ancestry magic stays separate from class spell slots and equipped attacks retain their source', () => {
  const gnome = build({ ancestry: 'gnome', ancestryLineage: 'forest', ancestryCastingAbility: 'wis' });
  assert.deepEqual(gnome.spellChecks, []);
  assert.deepEqual(itemsFor(summariseSheet(gnome), 'magic').map(item => [item.text, item.detail]), [
    ['Minor Illusion', 'Gnome cantrip'],
    ['Speak with Animals', 'Gnome spell'],
  ]);
  const aasimar = build({ classId: 'cleric', ancestry: 'aasimar', cantrips: ['Light', 'Guidance'] });
  const light = itemsFor(summariseSheet(aasimar), 'magic').filter(item => item.text === 'Light');
  assert.deepEqual(light.map(item => item.detail), ['Aasimar cantrip']);

  const tiefling = build({ ancestry: 'tiefling', ancestryCastingAbility: 'wis', abilities: { wis: 3 } });
  const infernal = updateCharacter(tiefling, { ancestryLineage: 'infernal' });
  assert.equal(infernal.weapon, 'firebolt');
  assert.equal(calculate(infernal).attack, 5);
  const summary = summariseSheet(infernal);
  assert.equal(itemsFor(summary, 'equipment')[0].detail, 'Tiefling cantrip');
  assert.ok(itemsFor(summary, 'magic').some(item => item.text === 'Thaumaturgy'));
  const chthonic = updateCharacter(infernal, { ancestryLineage: 'chthonic' });
  assert.equal(chthonic.weapon, 'chilltouch');
  assert.equal(calculate(chthonic).damage, '1d10');
  const orc = updateCharacter(chthonic, { ancestry: 'orc' });
  assert.equal(orc.weapon, 'crossbow');
  assert.equal(orc.ancestryCastingAbility, '');
  assert.equal(orc.ancestryLineage, '');
});

test('elf cantrips appear once with their source, including class and attack overlaps', () => {
  const shared = summariseSheet(build({ ancestry: 'elf', classId: 'bard', elfCantrip: '  mAgE   hAnD  ' }));
  const cantrip = itemsFor(shared, 'magic').filter(item => key(item.text) === 'mage hand');
  assert.deepEqual(cantrip.map(item => [item.text, item.detail]), [['Mage Hand', 'Elf cantrip']]);
  const keenSenses = itemsFor(shared, 'traits').find(item => item.text === 'Keen Senses');
  assert.match(keenSenses?.info ?? '', /Insight, Perception, or Survival/);
  assert.doesNotMatch(textFor(shared), /Extra cantrip/i);

  const attack = summariseSheet(build({ ancestry: 'elf', classId: 'wizard', weapon: 'firebolt', elfCantrip: '  FIRE BOLT ' }));
  assert.equal(itemsFor(attack, 'magic').some(item => key(item.text) === 'fire bolt'), false);
  assert.equal(itemsFor(attack, 'equipment')[0].text, 'Fire Bolt');
  assert.equal(itemsFor(attack, 'equipment')[0].detail, 'Elf cantrip');

  const martial = summariseSheet(build({ ancestry: 'elf', elfCantrip: '  Dancing   Lights ' }));
  assert.equal(itemsFor(martial, 'magic')[0].text, 'Dancing Lights');
  const unfinished = build({ ancestry: 'elf', elfCantrip: '  ' });
  assert.equal(itemsFor(summariseSheet(unfinished), 'magic').length, 0);
  assert.ok(calculate(unfinished).missing.includes('Choose your extra elf cantrip'));
});

test('Simplified shows the Human origin feat alongside class features', () => {
  const character = build({ classId: 'rogue', ancestry: 'human', level: 2, humanOriginFeat: 'Alert' });
  const sections = summariseSheet(character);
  assert.match(textFor(sections), /Human origin feat · Alert/);
  assert.match(textFor(sections), /Thievery \/ stealth/);
  assert.match(textFor(sections), /Cunning Action/);
  const backstabbing = itemsFor(sections, 'traits').filter(item => /backstabbing/i.test(item.text));
  assert.deepEqual(backstabbing.map(item => item.text), ['Backstabbing (+1d6 damage).']);
  assert.equal((calculate(character).damage.match(/\+1d6/g) ?? []).length, 1);
  assert.match(calculate(character).damage, /\+1d6$/);
  const bard = textFor(summariseSheet(build({ classId: 'bard', humanOriginFeat: 'Musician' })));
  assert.match(bard, /3 inspiration dice/);
  assert.match(bard, /Human origin feat · Musician/);
});

test('class check bonuses appear in the matching class’s traits in every rules mode', () => {
  const bonuses = {
    rogue: ['Thievery / stealth', '+3 to stealth, sleight of hand, and lockpicking checks.'],
    bard: ['Charisma / social interaction', '+2 to persuasion, deception, and performance checks.'],
    ranger: ['Wilderness / tracking', '+2 to survival, tracking, and navigation checks.'],
  };
  for (const { id: classId } of CLASSES) for (const edition of Object.keys(RULES_MODES)) {
    const traits = itemsFor(summariseSheet(build({ classId, edition })), 'traits');
    const details = traits.filter(item => Object.values(bonuses).some(([name]) => name === item.text))
      .map(item => [item.text, item.info]);
    assert.deepEqual(details, bonuses[classId] ? [bonuses[classId]] : []);
  }
});

test('only the chosen fighting style is shown, at the levels that grant it', () => {
  for (const classId of ['fighter', 'paladin', 'ranger']) for (const level of [1, 2]) for (const style of STYLES) {
    const sections = summariseSheet(build({ classId, level, style: style.id }));
    const styles = allItems(sections).filter(item => /fighting style/i.test(item.text));
    const available = classId === 'fighter' || level === 2;
    assert.equal(styles.length, available ? 1 : 0);
    if (available) assert.equal(styles[0].text, `${style.name} fighting style`);
  }
});

test('Attack & Equipment shows each class’s armor formula and example', () => {
  for (const [classes, text, detail] of [
    [['fighter', 'paladin', 'ranger', 'cleric'], 'Medium armor (13 + DEX, max +2 from DEX)', 'e.g. chain shirt'],
    [['rogue', 'bard', 'druid', 'warlock'], 'Light armor (12 + DEX)', 'e.g. studded leather'],
    [['barbarian'], 'No armor (10 + DEX + CON)', 'Unarmored Defense'],
    [['monk'], 'No armor (10 + DEX + WIS)', 'Unarmored Defense'],
    [['wizard', 'sorcerer'], 'No armor (10 + DEX)', undefined],
  ]) for (const classId of classes) {
    const equipment = itemsFor(summariseSheet(build({ classId })), 'equipment');
    assert.deepEqual(equipment.filter(item => item.id === 'armor'), [{ id: 'armor', text, detail }], classId);
  }

  const wizard = build({ classId: 'wizard', mageArmor: true });
  const armor = itemsFor(summariseSheet(wizard), 'equipment').find(item => item.id === 'armor');
  assert.equal(armor.text, 'No armor (13 + DEX)');
  assert.equal(armor.detail, 'Mage Armor active');
});

test('selected spell effects are kept with the spell; unselected effects are hidden', () => {
  for (const classId of ['bard', 'cleric', 'druid']) {
    const chosen = summariseSheet(build({ classId, spells: ['Healing Word'] }));
    const entries = allItems(chosen).filter(item => item.text.includes('Healing Word'));
    assert.equal(entries.length, 1);
    assert.equal(entries[0].detail, classId === 'bard' ? '2d4 + CHA' : '2d4 + WIS');
    assert.doesNotMatch(textFor(summariseSheet(build({ classId }))), /Healing Word/);
  }
  for (const [edition, effect] of [['5e', '1d4 + 4'], ['5.5e', '2d4 + 4'], ['simplified', '2d4 + 4']]) {
    const sections = summariseSheet(build({ classId: 'wizard', edition, spells: ['False Life'] }));
    const entries = allItems(sections).filter(item => item.text.includes('False Life'));
    assert.equal(entries.length, 1);
    assert.equal(entries[0].detail, effect);
  }
  assert.doesNotMatch(textFor(summariseSheet(build({ classId: 'wizard' }))), /False Life/);
});

test('Mage Armor has one entry whether selected, active, or both', () => {
  for (const mageArmor of [false, true]) for (const spells of [[], ['Mage Armor']]) {
    const sections = summariseSheet(build({ classId: 'wizard', mageArmor, spells }));
    const entries = allItems(sections).filter(item => item.text === 'Mage Armor');
    assert.equal(entries.length, mageArmor || spells.length ? 1 : 0);
    if (entries.length) assert.equal(entries[0].detail, mageArmor ? 'Active' : undefined);
  }
});

test('summary generation keeps source rules and saved choices intact', () => {
  const character = build({ ancestry: 'elf', classId: 'bard', elfCantrip: ' mage hand ', spells: ['Healing Word'] });
  const before = JSON.stringify({ character, classes: CLASSES, ancestries: ANCESTRIES });
  summariseSheet(character);
  assert.equal(JSON.stringify({ character, classes: CLASSES, ancestries: ANCESTRIES }), before);
  assert.ok(CLASSES.find(item => item.id === 'fighter').features.some(item => item.text.includes('or +1 AC')));
});

function* spellSelections(characterClass, level) {
  const spells = characterClass.spells ?? [];
  for (let mask = 0; mask < 2 ** spells.length; mask++) {
    const selected = spells.filter((_, index) => mask & (1 << index));
    if (selected.length <= spellCountFor(characterClass, level)) yield selected;
  }
}

test('all supported sheet choices retain each ability once across ancestry, class, edition and level', t => {
  let checked = 0;
  const coverage = new Set();
  for (const ancestry of ANCESTRIES) for (const characterClass of CLASSES)
  for (const edition of Object.keys(RULES_MODES)) for (const level of [1, 2]) {
    const base = build({ ancestry: ancestry.id, classId: characterClass.id, edition, level });
    for (const weapon of weaponsFor(base))
    for (const style of hasStyle(base) ? STYLES.map(item => item.id) : [base.style])
    for (const shield of canShield({ ...base, weapon }) ? [false, true] : [false])
    for (const mageArmor of characterClass.spells?.includes('Mage Armor') ? [false, true] : [false])
    for (const cantrip of characterClass.chooseCantrip ? characterClass.cantrips : [base.cantrip])
    for (const spells of spellSelections(characterClass, level)) {
      // Free text has infinitely many values. Cover the distinct behaviours:
      // blank, unique, class overlap, attack overlap, case/spacing, and spell overlap.
      const elfChoices = ancestry.id === 'elf' ? new Set([
        '', '  ', '  Dancing   Lights  ', ...(characterClass.cantrips ?? []),
        ...(WEAPONS[weapon].spell ? [WEAPONS[weapon].name, `  ${WEAPONS[weapon].name.toUpperCase()}  `] : []),
        ...(characterClass.spells ?? []),
      ]) : [''];
      for (const elfCantrip of elfChoices) {
        const c = build({ ...base, weapon, style, shield, mageArmor, cantrip, cantrips: characterClass.chooseCantrip ? [cantrip] : base.cantrips, spells, spellSelections: undefined, elfCantrip });
        const stats = calculate(c);
        const sections = summariseSheet(c, stats);
        const text = textFor(sections);
        const magic = itemsFor(sections, 'magic');
        const names = new Map(magic.map(item => [key(item.text), item]));
        const equipment = itemsFor(sections, 'equipment');
        const context = `${ancestry.id}/${characterClass.id}/${edition}/${level}/${weapon}`;
        checked++;
        coverage.add(`${ancestry.id}/${characterClass.id}/${edition}/${level}`);

        assert.equal(names.size, magic.length, context);
        assert.equal(new Set(sections.map(section => section.id)).size, sections.length, context);
        for (const section of sections) {
          assert.ok(section.items.length > 0, context);
          assert.equal(new Set(section.items.map(item => item.id)).size, section.items.length, context);
          for (const item of section.items) assert.ok(item.text.trim(), context);
        }
        assert.doesNotMatch(text, /\bundefined\b|\bNaN\b|Extra cantrip|Fighting style:|proficiency (?:die|dice)/i, context);
        assert.equal(allItems(sections).filter(item => /fighting style/i.test(item.text)).length, hasStyle(c) ? 1 : 0, context);
        assert.equal(itemsFor(sections, 'traits').filter(item => /backstabbing/i.test(item.text)).length, c.classId === 'rogue' ? 1 : 0, context);

        for (const name of [...stats.cantrips, ...c.spells]) {
          assert.ok(names.has(key(name)) || (stats.weapon.spell && key(stats.weapon.name) === key(name)), `${context}: missing ${name}`);
        }
        if (ancestry.id === 'elf' && elfCantrip.trim()) {
          if (stats.weapon.spell && key(elfCantrip) === key(stats.weapon.name)) {
            assert.equal(names.has(key(elfCantrip)), false, context);
            assert.equal(equipment[0].detail, 'Elf cantrip', context);
          } else {
            assert.match(names.get(key(elfCantrip))?.detail ?? '', /Elf cantrip/, context);
          }
        }
        if (c.mageArmor) assert.match(names.get('mage armor')?.detail ?? '', /Active/, context);
      }
    }
  }
  assert.equal(coverage.size, ANCESTRIES.length * CLASSES.length * Object.keys(RULES_MODES).length * 2);
  t.diagnostic(`Checked ${checked.toLocaleString('en-GB')} sheet combinations across ${coverage.size} ancestry/class/edition/level combinations.`);
});

test('Magic Initiate adds two distinct cantrips and one spell independently of class choices', () => {
  for (const [list, first, second, spell] of [
    ['Cleric', 'Guidance', 'Thaumaturgy', 'Bless'],
    ['Druid', 'Guidance', 'Shape Water', 'Entangle'],
    ['Wizard', 'Mage Hand', 'Minor Illusion', 'Shield'],
  ]) for (const classId of ['fighter', 'bard']) {
    const base = build({ classId, edition: '5.5e', spells: ['Silent Image'] });
    const selected = build({ ...base, originFeat: `Magic Initiate (${list})`,
      initiateCantrips: [first, second], initiateSpell: spell });
    const saved = normaliseCharacter(JSON.parse(JSON.stringify(selected)));
    assert.deepEqual(saved.initiateCantrips, [first, second]);
    assert.equal(saved.initiateSpell, spell);
    const magic = itemsFor(summariseSheet(saved), 'magic');
    for (const name of [first, second, spell]) {
      assert.equal(magic.filter(item => item.text === name && item.detail?.includes('Magic Initiate')).length, 1);
    }
    assert.deepEqual(build({ ...saved, initiateCantrips: [first, first] }).initiateCantrips, [first, '']);
    const removed = build({ ...saved, originFeat: 'Alert' });
    assert.deepEqual(summariseSheet(removed), summariseSheet(build({ ...base, originFeat: 'Alert' })));
    assert.deepEqual(removed.spellChecks, base.spellChecks);
  }
});

test('Human origin feats save independently and apply only to Human characters', () => {
  const character = build({
    classId: 'barbarian', edition: '5.5e', name: 'Rowan', originFeat: 'Magic Initiate (Cleric)',
    abilities: { str: 3, dex: 0, con: 3, int: 0, wis: 0, cha: 0 },
    initiateCantrips: ['Guidance', 'Thaumaturgy'], initiateSpell: 'Bless',
    humanOriginFeat: 'Magic Initiate (Druid)',
    humanInitiateCantrips: ['Guidance', 'Shape Water'], humanInitiateSpell: 'Entangle',
  });
  const saved = normaliseCharacter(JSON.parse(JSON.stringify(character)));
  assert.deepEqual(saved, character);
  const sections = summariseSheet(saved);
  assert.deepEqual(itemsFor(sections, 'traits').map(item => item.text), [
    'Human origin feat · Magic Initiate (Druid)',
    'Origin feat · Magic Initiate (Cleric)',
  ]);
  const magic = itemsFor(sections, 'magic');
  assert.deepEqual(magic.filter(item => item.text === 'Guidance').map(item => item.detail), [
    'Magic Initiate cantrip · Human Magic Initiate cantrip',
  ]);
  assert.ok(magic.some(item => item.text === 'Entangle' && item.detail === 'Human Magic Initiate spell'));
  assert.deepEqual(calculate(saved).missing, []);

  const unfinished = build({ ...saved, humanInitiateSpell: '' });
  assert.deepEqual(calculate(unfinished).missing, ['Choose a Human Magic Initiate spell']);
  const dwarf = build({ ...unfinished, ancestry: 'dwarf' });
  assert.doesNotMatch(textFor(summariseSheet(dwarf)), /Human origin feat|Human Magic Initiate|Shape Water/);
  assert.deepEqual(calculate(dwarf).missing, []);
  assert.deepEqual(build({ ...dwarf, ancestry: 'human' }), unfinished);

  const changed = build({ ...saved, humanOriginFeat: 'Skilled' });
  assert.deepEqual(changed.initiateCantrips, saved.initiateCantrips);
  assert.equal(changed.initiateSpell, saved.initiateSpell);
  assert.deepEqual(changed.humanInitiateCantrips, []);
  assert.equal(changed.humanInitiateSpell, '');
  assert.match(textFor(summariseSheet(changed)), /Human origin feat · Skilled/);
});

test('Magic Initiate True Strike appears once with its source when used as the attack', () => {
  const learned = build({
    humanOriginFeat: 'Magic Initiate (Wizard)',
    humanInitiateCantrips: ['True Strike', 'Mage Hand'],
  });
  assert.ok(itemsFor(summariseSheet(learned), 'magic').some(item => item.text === 'True Strike'));

  const sections = summariseSheet(build({ ...learned, weapon: 'truestrike', shield: true }));
  const strike = allItems(sections).filter(item => item.text.startsWith('True Strike'));
  assert.deepEqual(strike, [{ id: 'attack', text: 'True Strike · Shield', detail: 'Human Magic Initiate cantrip' }]);
});

test('Simplified keeps the Human origin feat active and restores the regular feat on return', () => {
  for (const edition of ['5e', '5.5e']) {
    const character = build({
      edition, name: 'Rowan', originFeat: 'Magic Initiate (Cleric)',
      abilities: { str: 3, dex: 0, con: 3, int: 0, wis: 0, cha: 0 },
      initiateCantrips: ['Thaumaturgy', ''], initiateSpell: 'Bless',
      humanOriginFeat: 'Magic Initiate (Druid)',
      humanInitiateCantrips: ['Guidance', 'Shape Water'], humanInitiateSpell: 'Entangle',
    });
    assert.deepEqual(calculate(character).missing, ['Choose two Magic Initiate cantrips']);

    const simplified = build({ ...character, edition: 'simplified' });
    const sheet = summariseSheet(simplified);
    assert.deepEqual(calculate(simplified).missing, []);
    assert.match(textFor(sheet), /Human origin feat · Magic Initiate \(Druid\)/);
    assert.match(textFor(sheet), /Entangle Human Magic Initiate spell/);
    assert.doesNotMatch(textFor(sheet), /Magic Initiate \(Cleric\)|Thaumaturgy|Bless/i);
    const dwarf = build({ ...simplified, ancestry: 'dwarf' });
    assert.doesNotMatch(textFor(summariseSheet(dwarf)), /origin feat|Magic Initiate|Entangle/i);
    assert.deepEqual(build({ ...JSON.parse(JSON.stringify(simplified)), edition }), character);
  }
});
