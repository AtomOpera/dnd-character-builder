export const RULES_MODES = {
  simplified: { name: "Simplified", referenceEdition: "5.5e", usesStandardOriginFeat: false },
  "5.5e": { name: "5.5e", referenceEdition: "5.5e", usesStandardOriginFeat: true },
  "5e": { name: "5e", referenceEdition: "5e", usesStandardOriginFeat: true },
};

export const INITIATE_CLASSES = new Map([
  ["Magic Initiate (Cleric)", "cleric"],
  ["Magic Initiate (Druid)", "druid"],
  ["Magic Initiate (Wizard)", "wizard"],
]);
export const INITIATE_CASTING_ABILITIES = ["int", "wis", "cha"];
export const ORIGIN_FEATS = [
  "Alert",
  "Crafter",
  "Healer",
  "Lucky",
  ...INITIATE_CLASSES.keys(),
  "Musician",
  "Savage Attacker",
  "Skilled",
  "Tavern Brawler",
  "Tough",
];
export const ORIGIN_FEAT_SLOTS = [
  {
    feat: "originFeat",
    label: "Origin feat",
    cantrips: "initiateCantrips",
    spell: "initiateSpell",
    castingAbility: "initiateCastingAbility",
    initiateLabel: "Magic Initiate",
  },
  {
    ancestry: "human",
    feat: "humanOriginFeat",
    label: "Human origin feat",
    cantrips: "humanInitiateCantrips",
    spell: "humanInitiateSpell",
    castingAbility: "humanInitiateCastingAbility",
    initiateLabel: "Human Magic Initiate",
  },
];

export function originFeatSlotsFor(character) {
  const usesStandardOriginFeat = RULES_MODES[character.edition]?.usesStandardOriginFeat;
  return ORIGIN_FEAT_SLOTS.filter(({ ancestry }) =>
    ancestry ? ancestry === character.ancestry : usesStandardOriginFeat,
  );
}

export const ABILITIES = [
  {
    id: "str",
    name: "Strength",
    short: "STR",
    description: "Physical power",
    uses: "Powers most melee weapon attacks and helps with lifting, pushing, or moving heavy objects.",
    skills: [
      ["Athletics", "Climbing, jumping, swimming, grappling, shoving, and heavy physical feats."],
    ],
  },
  {
    id: "dex",
    name: "Dexterity",
    short: "DEX",
    description: "Agility & reflexes",
    uses: "Powers most ranged weapon attacks and can power finesse melee attacks. It also affects initiative and contributes to Armor Class when the armor allows it.",
    skills: [
      ["Acrobatics", "Balance, tumbling, flips, and staying upright on tricky footing."],
      ["Sleight of Hand", "Pickpocketing, concealing objects, card tricks, and manual larceny."],
      ["Stealth", "Hiding, moving silently, and slipping past enemies."],
    ],
  },
  {
    id: "con",
    name: "Constitution",
    short: "CON",
    description: "Stamina & resilience",
    uses: "Measures physical toughness and helps determine your maximum hit points as you level up.",
    skillNote: "used for raw endurance checks, hit points, and concentration/fortitude saves rather than named skills",
  },
  {
    id: "int",
    name: "Intelligence",
    short: "INT",
    description: "Logical ability",
    uses: "Used for reasoning, recalling information, and casting wizard spells.",
    skills: [
      ["Arcana", "Spells, magic items, planes of existence, and magical lore."],
      ["History", "Past events, kingdoms, wars, and civilizations."],
      ["Investigation", "Searching for clues, deduction, and figuring out how mechanisms work."],
      ["Nature", "Terrain, plants, weather, and wild creatures."],
      ["Religion", "Deities, rites, holy symbols, and cults."],
    ],
  },
  {
    id: "wis",
    name: "Wisdom",
    short: "WIS",
    description: "Instinct & willpower",
    uses: "Used to notice your surroundings and read people or animals. It also powers cleric, druid, and ranger spellcasting.",
    skills: [
      ["Animal Handling", "Calming, controlling, riding, or reading animals."],
      ["Insight", "Reading body language, motives, and detecting lies."],
      ["Medicine", "Stabilizing dying creatures, diagnosing illness, and treating wounds."],
      ["Perception", "Spotting details, hearing noises, and general sensory awareness."],
      ["Survival", "Tracking, foraging, navigating wilderness, and avoiding hazards."],
    ],
  },
  {
    id: "cha",
    name: "Charisma",
    short: "CHA",
    description: "Appeal & presence",
    uses: "Used to influence people and make an impression. It also powers bard, paladin, sorcerer, and warlock spellcasting.",
    skills: [
      ["Deception", "Lying, bluffing, and disguising the truth."],
      ["Intimidation", "Coercing or influencing others through threats and presence."],
      ["Performance", "Music, dance, acting, and entertaining a crowd."],
      ["Persuasion", "Diplomacy, charm, negotiation, and honest appeal."],
    ],
  },
];

export const ANCESTRIES = [
  { id: "dwarf", name: "Dwarf", icon: "mountain", benefit: "+1 HP per level" },
  {
    id: "elf",
    name: "Elf",
    icon: "leaf",
    benefit: "Extra cantrip · keen senses",
  },
  {
    id: "halfling",
    name: "Halfling",
    icon: "clover",
    benefit: "Reroll a 1 once per turn · Hide while obscured",
  },
  {
    id: "human",
    name: "Human",
    icon: "sun",
    benefit: "Extra origin feat",
  },
  {
    id: "other",
    name: "Other",
    icon: "sparkles",
    benefit: "Write your own ancestry",
  },
];

export const RITUAL_SPELLS = ["Detect Magic", "Find Familiar"];

export const ARMOR = {
  barbarian: { name: "No armor", baseAc: 10, usesCon: true, detail: "Unarmored Defense" },
  medium: { name: "Medium armor", baseAc: 13, dexCap: 2, detail: "e.g. chain shirt" },
  light: { name: "Light armor", baseAc: 12, detail: "e.g. studded leather" },
  wizard: { name: "No armor", baseAc: 10 },
  mageArmor: { name: "No armor", baseAc: 13, detail: "Mage Armor active" },
};

export const CLASSES = [
  {
    id: "barbarian",
    name: "Barbarian",
    group: "Martials",
    icon: "axe",
    hp: 12,
    armor: "barbarian",
    focus: "STR · CON",
    description: "Raw strength. Natural resilience.",
    features: [],
    legacy: "",
  },
  {
    id: "fighter",
    name: "Fighter",
    group: "Martials",
    icon: "swords",
    hp: 10,
    armor: "medium",
    focus: "STR or DEX",
    description: "Versatile weapons. Steady defense.",
    features: [
      { level: 1, text: "Self-heal: 1d10 + level HP, once per turn, 3/day." },
      {
        level: 1,
        text: "Fighting style: +2 ranged attack, +2 one-handed damage, or +1 AC.",
        sheetText: false,
      },
      { level: 2, text: "Action Surge." },
    ],
  },
  {
    id: "paladin",
    name: "Paladin",
    group: "Martials",
    icon: "shield",
    hp: 10,
    armor: "medium",
    focus: "STR · CHA",
    description: "A shield, a promise, a little magic.",
    features: [
      { level: 1, text: "Lay on Hands." },
      {
        level: 1,
        text: "5.5e: 2 spells. Spell names are not specified in the table.",
      },
      { level: 2, text: "Fighting style.", sheetText: false },
    ],
  },
  {
    id: "ranger",
    name: "Ranger",
    group: "Martials",
    icon: "bow",
    hp: 10,
    armor: "medium",
    focus: "DEX · WIS",
    description: "A keen eye. A practiced hunter.",
    features: [
      {
        level: 1,
        text: "Wilderness / tracking",
        info: "+2 to survival, tracking, and navigation checks.",
      },
      { level: 1, text: "5.5e: Hunter’s Mark, 2/day." },
      {
        level: 1,
        text: "5.5e: 2 spells. Spell names are not specified in the table.",
      },
      { level: 2, text: "Fighting style.", sheetText: false },
    ],
  },
  {
    id: "rogue",
    name: "Rogue",
    group: "Martials",
    icon: "dagger",
    hp: 8,
    armor: "light",
    focus: "DEX",
    description: "Quick hands. Perfect timing.",
    features: [
      {
        level: 1,
        text: "+1d6 damage when attacking.",
        sheetText: "Backstabbing (+1d6 damage).",
      },
      {
        level: 1,
        text: "Thievery / stealth",
        info: "+3 to stealth, sleight of hand, and lockpicking checks.",
      },
      { level: 2, text: "Cunning Action." },
    ],
  },
  {
    id: "bard",
    name: "Bard",
    group: "Casters",
    icon: "music",
    hp: 8,
    armor: "light",
    casting: "cha",
    focus: "CHA · DEX",
    description: "A little charm goes a long way.",
    chooseCantrip: true,
    cantrips: ["Mage Hand", "Minor Illusion"],
    spellCount: 4,
    spellCounterCount: 2,
    spells: [
      "Detect Magic",
      "Dissonant Whispers",
      "Healing Word",
      "Silent Image",
    ],
    features: [
      { level: 1, text: "3 inspiration dice." },
      {
        level: 1,
        text: "Charisma / social interaction",
        info: "+2 to persuasion, deception, and performance checks.",
      },
      {
        level: 1,
        text: "Healing Word: 2d4 + CHA.",
        spell: "Healing Word",
        spellEffect: "2d4 + CHA",
      },
    ],
    legacy:
      "5e: crossbow damage 1d8 + DEX; dagger damage 1d4 + DEX. The table’s 5.5e option is True Strike (1d8 + CHA).",
  },
  {
    id: "cleric",
    name: "Cleric",
    group: "Casters",
    icon: "sun",
    hp: 8,
    armor: "medium",
    casting: "wis",
    focus: "WIS",
    description: "Guidance, healing, and conviction.",
    cantrips: ["Guidance", "Thaumaturgy"],
    spellCount: 4,
    spellCounterCount: 2,
    spells: ["Bless", "Cure Wounds", "Detect Magic", "Healing Word"],
    features: [
      {
        level: 1,
        text: "Healing Word: 2d4 + WIS.",
        spell: "Healing Word",
        spellEffect: "2d4 + WIS",
      },
      { level: 2, text: "Channel Divinity, 2/day." },
    ],
  },
  {
    id: "druid",
    name: "Druid",
    group: "Casters",
    icon: "leaf",
    hp: 8,
    armor: "light",
    casting: "wis",
    focus: "WIS",
    description: "Wild magic. A natural connection.",
    cantrips: ["Guidance", "Shape Water"],
    spellCount: 4,
    spellCounterCount: 2,
    spells: ["Entangle", "Goodberry", "Detect Magic", "Healing Word"],
    features: [
      {
        level: 1,
        text: "Wild Shape and Wild Companion (level not specified in the table).",
      },
      {
        level: 1,
        text: "Healing Word: 2d4 + WIS.",
        spell: "Healing Word",
        spellEffect: "2d4 + WIS",
      },
    ],
    legacy:
      "AC is 12 + DEX, with +2 when a shield is equipped.",
  },
  {
    id: "warlock",
    name: "Warlock",
    group: "Casters",
    icon: "flame",
    hp: 8,
    armor: "light",
    casting: "cha",
    focus: "CHA",
    description: "A pact with something powerful.",
    chooseCantrip: true,
    cantrips: ["Mage Hand", "Minor Illusion"],
    spellCount: 2,
    spellCounterCount: 2,
    spells: ["Armor of Agathys", "Detect Magic", "Hex", "Hellish Rebuke"],
    features: [
      { level: 1, text: "5.5e: Familiar+. 5e: no invocations." },
      { level: 2, text: "1 extra spell slot and 2 invocations." },
      {
        level: 2,
        text: "5.5e: Magical Cunning. 5e: no familiar until level 3.",
      },
    ],
    legacy:
      "5e: Eldritch Blast deals 1d10, adding CHA after level 1. The 5.5e attack in the table is True Strike (1d8 + CHA). The source lists four spells despite saying “2 of 2”; this builder lets you choose two of those four.",
  },
  {
    id: "wizard",
    name: "Wizard",
    group: "Casters",
    icon: "book",
    hp: 6,
    armor: "wizard",
    casting: "int",
    focus: "INT",
    description: "Curiosity is its own kind of magic.",
    cantrips: ["Mage Hand", "Minor Illusion"],
    spellCount: 6,
    spellCounterCount: 3,
    spells: [
      "Detect Magic",
      "False Life",
      "Find Familiar",
      "Mage Armor",
      "Shield",
      "Silent Image",
    ],
    features: [
      {
        level: 1,
        text: "False Life: 5.5e 2d4 + 4; 5e 1d4 + 4.",
        spell: "False Life",
        spellEffect: { "5.5e": "2d4 + 4", "5e": "1d4 + 4" },
      },
      { level: 2, text: "Scholar / school tradition." },
    ],
    legacy:
      "5e: attack with DEX, crossbow 1d8 + DEX or dagger 1d4 + DEX. In 5.5e, True Strike uses INT and deals 1d8 + INT. Mage Armor changes AC from 10 + DEX to 13 + DEX.",
  },
];

export const WEAPONS = {
  longsword: {
    id: "longsword",
    name: "Longsword",
    ability: "str",
    dice: "1d8",
    melee: true,
  },
  rapier: {
    id: "rapier",
    name: "Rapier",
    ability: "dex",
    dice: "1d8",
    melee: true,
  },
  trident: {
    id: "trident",
    name: "Trident",
    ability: "str",
    dice: "1d8",
    ranged: true,
  },
  longbow: {
    id: "longbow",
    name: "Longbow",
    ability: "dex",
    dice: "1d8",
    ranged: true,
    twoHanded: true,
  },
  greatsword: {
    id: "greatsword",
    name: "Greatsword",
    ability: "str",
    dice: "2d6",
    melee: true,
    twoHanded: true,
  },
  crossbow: {
    id: "crossbow",
    name: "Crossbow",
    ability: "dex",
    dice: "1d8",
    ranged: true,
    twoHanded: true,
  },
  dualblades: {
    id: "dualblades",
    name: "Dual scimitars / shortswords",
    ability: "dex",
    dice: "2d6",
    melee: true,
    twoHanded: true,
  },
  dagger: {
    id: "dagger",
    name: "Dagger",
    ability: "dex",
    dice: "1d4",
    melee: true,
  },
  truestrike: {
    id: "truestrike",
    name: "True Strike",
    dice: "1d8",
    spell: true,
    classes: ["bard", "warlock", "wizard"],
    referenceEdition: "5.5e",
  },
  tollthedead: {
    id: "tollthedead",
    name: "Toll the Dead",
    dice: "1d12",
    save: true,
    spell: true,
    classes: ["cleric", "warlock", "wizard"],
  },
  shillelagh: {
    id: "shillelagh",
    name: "Shillelagh",
    dice: "1d8",
    melee: true,
    spell: true,
    classes: ["druid"],
  },
  eldritchblast: {
    id: "eldritchblast",
    name: "Eldritch Blast",
    dice: "1d10",
    spell: true,
    classes: ["warlock"],
  },
  firebolt: {
    id: "firebolt",
    name: "Fire Bolt",
    dice: "1d10",
    spell: true,
    classes: ["wizard"],
  },
};

export const STYLES = [
  {
    id: "dueling",
    name: "Dueling",
    description: "+2 one-handed weapon damage",
  },
  { id: "archery", name: "Archery", description: "+2 ranged attack" },
  { id: "defense", name: "Defense", description: "+1 armor class" },
];

const attackCantrips = Object.values(WEAPONS).filter((weapon) => weapon.spell);
const supportsAttackCantrip = (weapon, edition) =>
  !weapon.referenceEdition || weapon.referenceEdition === RULES_MODES[edition]?.referenceEdition;

export const cantripKey = (name) =>
  typeof name === "string" ? name.trim().replace(/\s+/g, " ").toLowerCase() : "";

export function attackCantripsFor({ classId, edition }) {
  return attackCantrips.filter((weapon) =>
    weapon.classes.includes(classId) && supportsAttackCantrip(weapon, edition),
  );
}

export function initiateAttackSlotFor(character, weapon) {
  return originFeatSlotsFor(character).find(({ feat, cantrips }) =>
    weapon.classes.includes(INITIATE_CLASSES.get(character[feat])) &&
    character[cantrips]?.includes(weapon.name),
  );
}

export function isElfAttackCantrip(character, weapon) {
  return character.ancestry === "elf" &&
    weapon.classes.includes("wizard") &&
    cantripKey(character.elfCantrip) === cantripKey(weapon.name);
}

function physicalWeaponsFor(character) {
  if (character.classId === "rogue")
    return ["rapier", "crossbow", "dualblades"];
  const characterClass = CLASSES.find((c) => c.id === character.classId);
  if (characterClass.group === "Martials")
    return ["longsword", "rapier", "trident", "longbow", "greatsword"];
  return ["dagger", "crossbow"];
}

export function weaponsFor(character) {
  const options = physicalWeaponsFor(character);
  for (const weapon of attackCantrips) {
    if (!supportsAttackCantrip(weapon, character.edition)) continue;
    const learnedByClass = weapon.classes.includes(character.classId) &&
      (character.cantrips?.includes(weapon.name) || character.extraCantrip === weapon.name);
    if (learnedByClass || initiateAttackSlotFor(character, weapon) || isElfAttackCantrip(character, weapon))
      options.push(weapon.id);
  }
  return options;
}
