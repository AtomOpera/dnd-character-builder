import {
  ABILITIES, ANCESTRIES, CLASSES, METAMAGIC_INFO, ORIGIN_FEAT_INFO,
  RULES_MODES, STYLES, WEAPONS, cantripKey,
} from './data.js';

// Brief reminders; the full reference is available from each dialog.
export const SPELL_SUMMARIES = {
  "Armor of Agathys": "Gain temporary HP and retaliate with cold damage against nearby attackers.",
  "Blade Ward": "Use protective magic to make incoming attacks less dangerous.",
  "Bless": "Help allies with attack rolls and saving throws.",
  "Burning Hands": "Burn creatures in a cone of flame.",
  "Charm Person": "Attempt to charm a Humanoid into treating you as friendly.",
  "Chill Touch": "Deal necrotic damage and prevent the target from regaining HP briefly.",
  "Create Bonfire": "Create a magical fire that damages creatures in its space.",
  "Cure Wounds": "Touch a creature to restore HP.",
  "Detect Magic": "Sense nearby magic and examine visible magical auras.",
  "Dissonant Whispers": "Psychic whispers damage a creature and can force it to flee.",
  "Eldritch Blast": "Make a ranged spell attack that deals force damage.",
  "Entangle": "Conjure grasping plants that hinder movement and can restrain creatures.",
  "False Life": "Gain temporary HP.",
  "Feather Fall": "Slow falling creatures so they can land safely.",
  "Find Familiar": "Summon a spirit companion to assist and scout.",
  "Fire Bolt": "Hurl fire at a creature or object.",
  "Friends": "Use magical influence to help social interaction; the effect can sour afterward.",
  "Goodberry": "Create nourishing berries that restore a small amount of HP.",
  "Guidance": "Help a creature with an ability check.",
  "Healing Word": "Restore HP to a creature you can see as a bonus action.",
  "Hellish Rebuke": "React to being damaged by surrounding the attacker with fire.",
  "Hex": "Curse a creature, adding necrotic damage to your hits against it.",
  "Light": "Make a touched object shed light.",
  "Mage Armor": "Protect an unarmored creature with magical armor.",
  "Mage Hand": "Create a spectral hand to handle objects up to 30 ft. away. It can’t attack or carry more than 10 lb.",
  "Magic Missile": "Send automatically hitting darts of force at visible creatures.",
  "Mending": "Repair a small break or tear in an object.",
  "Message": "Whisper a magical message to someone who can whisper back.",
  "Mind Sliver": "Psychic damage disrupts a creature’s next saving throw.",
  "Minor Illusion": "Create a small visual illusion or a sound.",
  "Poison Spray": "Project a burst of poisonous magic at a creature.",
  "Prestidigitation": "Perform small magical tricks, such as cleaning or changing an object’s color.",
  "Ray of Frost": "A cold spell attack damages a creature and slows it briefly.",
  "Sacred Flame": "Radiant fire damages a creature unless it succeeds on a DEX save.",
  "Shape Water": "Move or reshape a small amount of water.",
  "Shield": "React to danger with a brief magical barrier that improves AC.",
  "Shillelagh": "Enchant a club or quarterstaff to use your spellcasting ability.",
  "Shocking Grasp": "A melee spell attack shocks a creature with lightning.",
  "Silent Image": "Create a movable visual illusion without sound or other sensations.",
  "Sorcerous Burst": "Make a spell attack with your choice of damage type.",
  "Speak with Animals": "Understand Beasts and communicate with them.",
  "Thaumaturgy": "Create minor supernatural effects, such as a booming voice.",
  "Thorn Whip": "A thorny vine damages and can pull a creature closer.",
  "Thunderwave": "A wave of thunder damages nearby creatures and can push them away.",
  "Toll the Dead": "Necrotic magic deals greater damage to an already injured target.",
  "True Strike": "In 5.5e, make a weapon attack using your spellcasting ability."
};

const styles = {
  dueling: 'Add 2 to damage rolls with a melee weapon held in one hand while wielding no other weapons.',
  archery: 'Add 2 to attack rolls made with ranged weapons.',
  defense: 'Gain 1 AC while wearing armor.',
};

export function summaryFor(name, edition = '5.5e') {
  const key = cantripKey(name).replace(/ \(two-handed\)$/, '');
  const referenceEdition = RULES_MODES[edition]?.referenceEdition ?? edition;
  if (key === 'simplified' || key === 'simplified rules') {
    return 'Use the supplied simplified table with the builder’s 5.5e options. Humans gain an extra Origin feat; the regular Origin feat is optional in the other modes.';
  }
  if (['rules', '5.5e', '5e'].includes(key)) {
    return referenceEdition === '5e'
      ? 'Use the builder’s 5e versions of supported attacks and spell effects. This sheet still follows the supplied simplified table and covers levels 1–2.'
      : 'Use the builder’s 2024 (5.5e) versions of supported attacks and spell effects. This sheet still follows the supplied simplified table and covers levels 1–2.';
  }
  if (key === 'level 1') return 'Start with your class’s starting HP plus CON. Your sheet shows the features available at level 1.';
  if (key === 'level 2') return 'Gain the level-2 features of your class. HP adds an average hit-die roll plus CON; Dwarven Toughness and Tough add their bonuses when applicable.';

  const ability = ABILITIES.find(item => cantripKey(item.name) === key);
  if (ability) return ability.uses;
  const feat = Object.keys(ORIGIN_FEAT_INFO).find(item => cantripKey(item) === key);
  if (feat) return ORIGIN_FEAT_INFO[feat];
  const metamagic = Object.keys(METAMAGIC_INFO).find(item => cantripKey(item) === key);
  if (metamagic) return METAMAGIC_INFO[metamagic];

  const ancestry = ANCESTRIES.find(item => cantripKey(item.name) === key);
  if (ancestry) {
    if (ancestry.id === 'other') return 'Give your ancestry a name and agree its traits, senses, and special abilities with your DM.';
    return [
      ancestry.benefit + '.',
      ancestry.traits?.map(({ text }) => text).join('; '),
    ].filter(Boolean).join(' ');
  }
  const lineage = ANCESTRIES.flatMap(item => item.lineages ?? [])
    .find(item => cantripKey(item.name) === key);
  if (lineage) return lineage.info;

  const characterClass = CLASSES.find(item => cantripKey(item.name) === key);
  if (characterClass) return `${characterClass.description} Starting HP: ${characterClass.hp} + CON. Key abilities: ${characterClass.focus}.`;
  const style = STYLES.find(item => [cantripKey(item.name), cantripKey(`${item.name} fighting style`)].includes(key));
  if (style) return styles[style.id];

  const spell = Object.keys(SPELL_SUMMARIES).find(item => cantripKey(item) === key);
  if (spell) {
    if (spell === 'True Strike' && referenceEdition === '5e') return 'Study a target to gain advantage on your next attack against it on your next turn, while concentrating.';
    return SPELL_SUMMARIES[spell];
  }
  const weapon = Object.values(WEAPONS).find(item => cantripKey(item.name) === key);
  if (weapon) {
    if (weapon.id === 'dualblades') return 'Both weapon attacks are combined into 2d6 + DEX in this sheet and use your bonus action.';
    return `${weapon.ranged ? 'Ranged' : 'Melee'} attack with ${weapon.dice} base damage in this sheet.${weapon.twoHanded ? ' Requires two hands.' : ''}`;
  }
  return 'This custom choice has no saved rules summary. Use Read more to find its reference and agree the details with your DM.';
}

export function referenceUrlFor(name, edition = '5.5e') {
  const referenceEdition = RULES_MODES[edition]?.referenceEdition ?? edition;
  const searchEdition = referenceEdition === '5.5e' ? '5.5' : referenceEdition;
  const query = new URLSearchParams({
    q: `dnd ${searchEdition} ${name.trim().toLowerCase()}`,
  });
  return `https://www.google.com/search?${query}`;
}
