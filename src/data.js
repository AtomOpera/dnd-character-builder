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
export const ORIGIN_FEAT_INFO = {
  "Alert": "Add your proficiency bonus to initiative. After rolling, you can swap initiative with a willing ally in the same combat, provided neither of you is incapacitated.",
  "Crafter": "Choose three artisan’s tool proficiencies. Nonmagical purchases cost 20% less. After a long rest, make one eligible Fast Crafting item; it lasts until your next long rest.",
  "Healer": "Use a healer’s kit as a Utilize action: the target spends one Hit Die and heals the roll + your proficiency bonus. Reroll healing dice showing 1 with this feat or a spell; keep the reroll.",
  "Lucky": "After each long rest, gain Luck Points equal to your proficiency bonus. Spend one for advantage on your D20 Test or disadvantage on an attack against you.",
  "Magic Initiate (Cleric)": "Learn two Cleric cantrips and one level-1 Cleric spell. Choose INT, WIS, or CHA for casting. Cast the level-1 spell free once per long rest, or use spell slots. On gaining a level, you can replace one chosen spell with another of the same level from the same list.",
  "Magic Initiate (Druid)": "Learn two Druid cantrips and one level-1 Druid spell. Choose INT, WIS, or CHA for casting. Cast the level-1 spell free once per long rest, or use spell slots. On gaining a level, you can replace one chosen spell with another of the same level from the same list.",
  "Magic Initiate (Wizard)": "Learn two Wizard cantrips and one level-1 Wizard spell. Choose INT, WIS, or CHA for casting. Cast the level-1 spell free once per long rest, or use spell slots. On gaining a level, you can replace one chosen spell with another of the same level from the same list.",
  "Musician": "Choose three instrument proficiencies. After a short or long rest, perform to give Heroic Inspiration to allies, up to your proficiency bonus in number.",
  "Savage Attacker": "Once on each turn when a weapon attack hits, roll the weapon’s damage dice twice and choose either result.",
  "Skilled": "Choose any three skill or tool proficiencies. You can take this feat more than once.",
  "Tavern Brawler": "Unarmed damage can be 1d4 + STR; reroll damage dice showing 1, keeping the reroll. Gain improvised-weapon proficiency. Once per turn, a damaging unarmed hit during your Attack action can push the target 5 ft.",
  "Tough": "Increase your maximum HP by 2 per character level. This bonus is included in your HP total.",
};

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

// The ancestry roster uses the 2024 PHB / SRD 5.2 rules in every builder mode.
const darkvision = range => ({
  text: `Darkvision (${range} ft.)`,
  info: `Within ${range} ft., you see dim light as bright light and darkness as dim light. In darkness, you see shades of gray instead of colors.`,
});

export const ANCESTRIES = [
  {
    id: "aasimar",
    name: "Aasimar",
    icon: "sun",
    benefit: "Celestial resistance · Healing Hands",
    cantrips: ["Light"],
    traits: [
      darkvision(60),
      { text: "Celestial Resistance · necrotic and radiant", info: "Halve any necrotic or radiant damage you take." },
      { text: "Healing Hands", info: "Touch a creature as a magic action to heal it for 2d4 HP, once per long rest." },
      { text: "Light Bearer · casts Light with CHA", info: "You know the Light cantrip and use Charisma as its spellcasting ability." },
    ],
  },
  {
    id: "dragonborn",
    name: "Dragonborn",
    icon: "flame",
    benefit: "Breath Weapon · draconic resistance",
    lineageLabel: "Draconic ancestry",
    lineages: [
      ["Black", "acid"], ["Blue", "lightning"], ["Brass", "fire"],
      ["Bronze", "lightning"], ["Copper", "acid"], ["Gold", "fire"],
      ["Green", "poison"], ["Red", "fire"], ["Silver", "cold"], ["White", "cold"],
    ].map(([dragon, damage]) => ({
      id: dragon.toLowerCase(),
      name: `${dragon} dragon`,
      detail: `1d10 ${damage} breath · ${damage} resistance`,
      info: `Your Breath Weapon deals ${damage} damage, and you take half damage from ${damage} sources.`,
    })),
    traits: [
      darkvision(60),
      {
        text: "Breath Weapon",
        info: "Replace one attack with a 15-ft. cone or a 30-ft. line 5 ft. wide. Targets make a DEX save against 10 + CON. Your draconic ancestry determines the damage type. Deal 1d10 on a failed save or half on a success. Two uses per long rest.",
      },
    ],
  },
  {
    id: "dwarf",
    name: "Dwarf",
    icon: "mountain",
    benefit: "+1 HP per level",
    traits: [
      darkvision(120),
      { text: "+1 HP per level", info: "Dwarven Toughness adds 1 to your maximum HP for each character level. This bonus is included in your HP total." },
    ],
  },
  {
    id: "elf",
    name: "Elf",
    icon: "leaf",
    benefit: "Extra cantrip · keen senses",
    traits: [
      darkvision(60),
      {
        text: "Keen Senses",
        info: "In Simplified and 5.5e, choose proficiency in Insight, Perception, or Survival. In 5e, you gain proficiency in Perception.",
      },
      {
        text: "Trance",
        info: "Meditate consciously for 4 hours to complete a long rest. Elves don’t need sleep and are immune to magical sleep.",
      },
    ],
  },
  {
    id: "gnome",
    name: "Gnome",
    icon: "sparkles",
    benefit: "Gnomish Cunning · lineage magic",
    defaultCastingAbility: "int",
    lineageLabel: "Gnomish lineage",
    traits: [
      darkvision(60),
      { text: "Gnomish Cunning · advantage on INT, WIS, and CHA saves", info: "Roll twice and take the higher result on Intelligence, Wisdom, and Charisma saving throws." },
    ],
    lineages: [
      {
        id: "forest",
        name: "Forest Gnome",
        cantrips: ["Minor Illusion"],
        spells: ["Speak with Animals"],
        info: "Cast Speak with Animals twice per long rest without a spell slot. You can also cast it using your spell slots.",
      },
      {
        id: "rock",
        name: "Rock Gnome",
        cantrips: ["Mending", "Prestidigitation"],
        info: "Spend 10 minutes casting Prestidigitation to make a tiny clockwork device with 1 HP and AC 5. A creature can touch it as a bonus action to trigger one Prestidigitation effect you chose when making it. Up to three devices can exist at once. Each lasts 8 hours or until you dismantle it with a Utilize action.",
      },
    ],
  },
  {
    id: "goliath",
    name: "Goliath",
    icon: "mountain",
    benefit: "Giant Ancestry · Powerful Build",
    lineageLabel: "Giant ancestry",
    traits: [
      { text: "35 ft. walking speed", info: "You can walk up to 35 ft. on your turn using your movement, before any other speed modifiers." },
      { text: "Powerful Build", info: "You count as one size larger for carrying capacity and have advantage on checks to escape a grapple." },
      { text: "Giant Ancestry · two uses per long rest", info: "Choose a giant ancestry below for its special benefit. At levels 1–2, you can use that benefit twice, regaining both uses after a long rest." },
    ],
    lineages: [
      { id: "cloud", name: "Cloud Giant", detail: "Cloud’s Jaunt", info: "As a bonus action, teleport up to 30 ft. to an empty space you can see." },
      { id: "fire", name: "Fire Giant", detail: "Fire’s Burn", info: "Add 1d10 fire damage when you hit and damage a target with an attack." },
      { id: "frost", name: "Frost Giant", detail: "Frost’s Chill", info: "On a damaging hit, add 1d6 cold damage and lower the target’s speed by 10 ft. until your next turn starts." },
      { id: "hill", name: "Hill Giant", detail: "Hill’s Tumble", info: "Knock a Large or smaller target prone when you hit and damage it with an attack." },
      { id: "stone", name: "Stone Giant", detail: "Stone’s Endurance", info: "Use your reaction when damaged to reduce that damage by 1d12 + CON." },
      { id: "storm", name: "Storm Giant", detail: "Storm’s Thunder", info: "When a creature within 60 ft. damages you, use your reaction to deal 1d8 thunder damage to it." },
    ],
  },
  {
    id: "halfling",
    name: "Halfling",
    icon: "clover",
    benefit: "Reroll a 1 once per turn · Hide while obscured",
    info: "The simplified table lets you reroll a natural 1 once per turn, using the new result, and attempt to Hide while obscured. In 5.5e, Luck applies whenever you roll a 1 on a D20 Test; Naturally Stealthy allows hiding behind a creature at least one size larger.",
  },
  {
    id: "human",
    name: "Human",
    icon: "sun",
    benefit: "Extra origin feat",
  },
  {
    id: "orc",
    name: "Orc",
    icon: "shield",
    benefit: "Adrenaline Rush · Relentless Endurance",
    traits: [
      darkvision(120),
      { text: "Adrenaline Rush", info: "Dash as a bonus action and gain 2 temporary HP. Two uses per short or long rest." },
      { text: "Relentless Endurance", info: "Stay at 1 HP when damage would reduce you to 0 HP without killing you outright. Once per long rest." },
    ],
  },
  {
    id: "tiefling",
    name: "Tiefling",
    icon: "flame",
    benefit: "Fiendish magic · damage resistance",
    defaultCastingAbility: "cha",
    lineageLabel: "Fiendish legacy",
    cantrips: ["Thaumaturgy"],
    traits: [
      darkvision(60),
    ],
    lineages: [
      { id: "abyssal", name: "Abyssal", detail: "Poison resistance", cantrips: ["Poison Spray"], info: "Take half poison damage and learn Poison Spray. Use your chosen ancestry casting ability for this cantrip and Thaumaturgy." },
      { id: "chthonic", name: "Chthonic", detail: "Necrotic resistance", cantrips: ["Chill Touch"], info: "Take half necrotic damage and learn Chill Touch. Use your chosen ancestry casting ability for this cantrip and Thaumaturgy." },
      { id: "infernal", name: "Infernal", detail: "Fire resistance", cantrips: ["Fire Bolt"], info: "Take half fire damage and learn Fire Bolt. Use your chosen ancestry casting ability for this cantrip and Thaumaturgy." },
    ],
  },
  {
    id: "other",
    name: "Other",
    icon: "sparkles",
    benefit: "Write your own ancestry",
  },
];

export function ancestryLineageFor(ancestry, lineageId) {
  return ancestry.lineages?.find(({ id }) => id === lineageId);
}

export function ancestryMagicFor(character, ancestry = ANCESTRIES.find(({ id }) => id === character.ancestry)) {
  const lineage = ancestry && ancestryLineageFor(ancestry, character.ancestryLineage);
  return {
    cantrips: [...(ancestry?.cantrips ?? []), ...(lineage?.cantrips ?? [])],
    spells: lineage?.spells ?? [],
  };
}

export const RITUAL_SPELLS = ["Detect Magic", "Find Familiar", "Speak with Animals"];
export const METAMAGIC_OPTIONS = [
  "Careful Spell", "Distant Spell", "Empowered Spell", "Extended Spell",
  "Heightened Spell", "Quickened Spell", "Seeking Spell", "Subtle Spell",
  "Transmuted Spell", "Twinned Spell",
];

export const METAMAGIC_INFO = {
  "Careful Spell": "1 Sorcery Point: protect up to CHA creatures (minimum one). They automatically save and take no damage if a successful save normally halves it.",
  "Distant Spell": "1 Sorcery Point: double a range of at least 5 ft., or make Touch range 30 ft.",
  "Empowered Spell": "1 Sorcery Point: reroll up to CHA damage dice (minimum one); keep rerolls. Can combine with another Metamagic option.",
  "Extended Spell": "1 Sorcery Point: double a duration of at least one minute, up to 24 hours; gain advantage on concentration saves.",
  "Heightened Spell": "2 Sorcery Points: one target has disadvantage on saves against the spell.",
  "Quickened Spell": "2 Sorcery Points: cast an action spell as a bonus action. No other level-1+ spell that turn.",
  "Seeking Spell": "1 Sorcery Point: reroll a missed spell attack; keep the reroll. Can combine with another Metamagic option.",
  "Subtle Spell": "1 Sorcery Point: omit components except materials with a listed cost or consumed materials.",
  "Transmuted Spell": "1 Sorcery Point: exchange acid, cold, fire, lightning, poison, or thunder damage for another listed type.",
  "Twinned Spell": "1 Sorcery Point: increase effective spell level by one when upcasting can add a target.",
};

export const ARMOR = {
  barbarian: { name: "No armor", baseAc: 10, bonusAbility: "con", detail: "Unarmored Defense" },
  monk: { name: "No armor", baseAc: 10, bonusAbility: "wis", detail: "Unarmored Defense" },
  medium: { name: "Medium armor", baseAc: 13, dexCap: 2, detail: "e.g. chain shirt" },
  light: { name: "Light armor", baseAc: 12, detail: "e.g. studded leather" },
  unarmored: { name: "No armor", baseAc: 10 },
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
      { level: 1, text: "Self-heal: 1d10 + level HP, once per turn, 3/day.", info: "Regain 1d10 + your Fighter level HP, up to your maximum. The supplied table allows three uses per day, at most once per turn." },
      {
        level: 1,
        text: "Fighting style: +2 ranged attack, +2 one-handed damage, or +1 AC.",
        info: "Choose Archery, Dueling, or Defense. Your selected style is applied to the matching attack, damage, or AC total.",
        sheetText: false,
      },
      { level: 2, text: "Action Surge.", info: "Take one additional action on your turn, once per short or long rest. In 5.5e, this additional action cannot be the Magic action." },
    ],
  },
  {
    id: "monk",
    name: "Monk",
    group: "Martials",
    icon: "wind",
    hp: 8,
    armor: "monk",
    focus: "DEX · WIS",
    description: "Fights with unarmed strikes and moves quickly in battle.",
    features: [
      {
        level: 1,
        text: "Martial Arts",
        info: "Use a d6 and your choice of STR or DEX for unarmed strikes and Monk weapons. You can strike unarmed as a bonus action. These benefits require no armor or shield and apply while unarmed or wielding only Monk weapons.",
      },
      { level: 1, text: "Unarmored Defense. AC is 10 + DEX + WIS.", info: "While wearing no armor and using no shield, add your Dexterity and Wisdom modifiers to 10 to determine AC." },
      {
        level: 2,
        text: "Monk’s Focus (2 points)",
        info: "Regain both points after a short or long rest. Spend 1 point on Flurry of Blows to strike twice unarmed as a bonus action. Patient Defense lets you Disengage as a bonus action, or spend 1 point to also Dodge. Step of the Wind lets you Dash as a bonus action, or spend 1 point to also Disengage and double your jump distance that turn. Focus save DC is 10 + WIS.",
      },
      { level: 2, text: "Unarmored Movement. Gain 10 ft. of speed without armor or a shield.", info: "Increase your walking speed by 10 ft. while wearing no armor and using no shield." },
      {
        level: 2,
        text: "Uncanny Metabolism",
        info: "When you roll initiative, you can restore your spent Focus Points and heal 1d6 + Monk level HP. You can do this once per long rest.",
      },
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
      { level: 1, text: "Lay on Hands.", info: "In 5.5e, use a bonus action to touch a creature and heal from a pool of 5 HP per Paladin level. Spend 5 points to remove Poisoned instead. Refill the pool after a long rest." },
      {
        level: 1,
        text: "5.5e: 2 spells. Spell names are not specified in the table.",
        info: "The supplied table grants two spells in 5.5e. Agree the spell choices with your DM; this builder does not assign names to them.",
      },
      { level: 2, text: "Fighting style.", info: "Choose Archery, Dueling, or Defense. Your selected style is applied to the matching attack, damage, or AC total.", sheetText: false },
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
      { level: 1, text: "5.5e: Hunter’s Mark, 2/day.", info: "In 5.5e, mark a creature as a bonus action while concentrating. Your hits deal an extra 1d6 force damage to it. Two free uses per long rest at these levels." },
      {
        level: 1,
        text: "5.5e: 2 spells. Spell names are not specified in the table.",
        info: "The supplied table grants two spells in 5.5e. Agree the spell choices with your DM; this builder does not assign names to them.",
      },
      { level: 2, text: "Fighting style.", info: "Choose Archery, Dueling, or Defense. Your selected style is applied to the matching attack, damage, or AC total.", sheetText: false },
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
        info: "The supplied table adds 1d6 to your attack damage. That extra die is already included in the damage summary.",
        sheetText: "Backstabbing (+1d6 damage).",
      },
      {
        level: 1,
        text: "Thievery / stealth",
        info: "+3 to stealth, sleight of hand, and lockpicking checks.",
      },
      { level: 2, text: "Cunning Action.", info: "On your turn, use a bonus action to Dash, Disengage, or Hide." },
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
      { level: 1, text: "3 inspiration dice.", info: "You have three d6 Bardic Inspiration dice in the supplied table. Grant a die to encourage an ally who can see or hear you; they can add it to a D20 Test." },
      {
        level: 1,
        text: "Charisma / social interaction",
        info: "+2 to persuasion, deception, and performance checks.",
      },
      {
        level: 1,
        text: "Healing Word: 2d4 + CHA.",
        info: "Healing Word restores 2d4 + your Charisma modifier HP using the supplied table’s healing rule.",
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
        info: "Healing Word restores 2d4 + your Wisdom modifier HP using the supplied table’s healing rule.",
        spell: "Healing Word",
        spellEffect: "2d4 + WIS",
      },
      { level: 2, text: "Channel Divinity, 2/day.", info: "Channel divine energy twice per day in the supplied table. Choose the effect available from your Cleric features, such as turning undead." },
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
        info: "Wild Shape lets you assume a beast form; Wild Companion summons a familiar. The supplied table does not specify when these become available, so confirm their use with your DM.",
      },
      {
        level: 1,
        text: "Healing Word: 2d4 + WIS.",
        info: "Healing Word restores 2d4 + your Wisdom modifier HP using the supplied table’s healing rule.",
        spell: "Healing Word",
        spellEffect: "2d4 + WIS",
      },
    ],
    legacy:
      "AC is 12 + DEX, with +2 when a shield is equipped.",
  },
  {
    id: "sorcerer",
    name: "Sorcerer",
    group: "Casters",
    icon: "sparkles",
    hp: 6,
    armor: "unarmored",
    casting: "cha",
    focus: "CHA",
    description: "Casts spells through innate magic.",
    cantrips: ["Light", "Prestidigitation", "Shocking Grasp", "Sorcerous Burst"],
    extraCantripSlot: false,
    spellCount: 2,
    level2SpellCount: 4,
    spellCounterCount: 2,
    level2SpellCounterCount: 3,
    spells: ["Burning Hands", "Charm Person", "Detect Magic", "Feather Fall", "Mage Armor", "Magic Missile", "Shield", "Thunderwave"],
    features: [
      {
        level: 1,
        text: "Innate Sorcery",
        info: "Twice per long rest, use a bonus action to empower your Sorcerer spells for one minute. You have advantage on their attack rolls and gain +1 to their save DCs.",
      },
      {
        level: 2,
        text: "Font of Magic (2 Sorcery Points)",
        info: "Recover spent points on a long rest. Expend a 1st-level slot to gain 1 point, or spend 2 points as a bonus action to create a 1st-level slot that expires on a long rest.",
      },
      {
        level: 2,
        text: "Metamagic",
        metamagic: true,
        info: "Learn two options. Spend Sorcery Points to modify a spell as you cast it. Apply one option per spell unless an option allows combining them.",
      },
    ],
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
    spellCounterCount: 1,
    level2SpellCounterCount: 2,
    spells: ["Armor of Agathys", "Detect Magic", "Hex", "Hellish Rebuke"],
    features: [
      { level: 1, text: "5.5e: Familiar+. 5e: no invocations.", info: "The supplied table gives a 5.5e Warlock an enhanced familiar. In 5e, Eldritch Invocations are not available at level 1." },
      { level: 2, text: "1 extra spell slot and 2 invocations.", info: "At level 2, you have a second Pact Magic spell slot and gain the two invocations listed by the supplied table. Pact Magic slots recover after a short or long rest." },
      {
        level: 2,
        text: "5.5e: Magical Cunning. 5e: no familiar until level 3.",
        info: "In 5.5e, perform a one-minute rite to recover one expended Pact Magic slot at these levels, once per long rest. In 5e, the table’s familiar arrives at level 3.",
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
    armor: "unarmored",
    casting: "int",
    focus: "INT",
    description: "Curiosity is its own kind of magic.",
    cantrips: ["Mage Hand", "Minor Illusion"],
    spellCount: 6,
    spellCounterCount: 2,
    level2SpellCounterCount: 3,
    spells: [
      "Detect Magic",
      "False Life",
      "Find Familiar",
      "Mage Armor",
      "Shield",
      "Silent Image",
    ],
    features: [
      { level: 1, text: "Arcane Recovery. Regain one expended spell slot after a short rest.", info: "At levels 1–2, recover one expended level-1 spell slot when you finish a short rest. Use Arcane Recovery once per long rest." },
      {
        level: 1,
        text: "False Life: 5.5e 2d4 + 4; 5e 1d4 + 4.",
        info: "False Life grants temporary HP: 2d4 + 4 in 5.5e, or 1d4 + 4 in the supplied 5e table. Temporary HP do not restore lost HP or add together.",
        spell: "False Life",
        spellEffect: { "5.5e": "2d4 + 4", "5e": "1d4 + 4" },
      },
      { level: 2, text: "Scholar / school tradition.", info: "In 5.5e, Scholar grants Expertise in a proficient knowledge skill. In 5e, choose your Arcane Tradition at level 2." },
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
  unarmedstrike: {
    id: "unarmedstrike",
    name: "Unarmed Strike",
    ability: "str",
    dice: "1d6",
    melee: true,
    monkWeapon: true,
  },
  dagger: {
    id: "dagger",
    name: "Dagger",
    ability: "dex",
    dice: "1d4",
    melee: true,
    monkWeapon: true,
  },
  spear: {
    id: "spear",
    name: "Spear",
    ability: "str",
    dice: "1d6",
    melee: true,
    monkWeapon: true,
  },
  quarterstaff: {
    id: "quarterstaff",
    name: "Quarterstaff",
    ability: "str",
    dice: "1d6",
    melee: true,
    monkWeapon: true,
  },
  shortsword: {
    id: "shortsword",
    name: "Shortsword",
    ability: "dex",
    dice: "1d6",
    melee: true,
    monkWeapon: true,
  },
  truestrike: {
    id: "truestrike",
    name: "True Strike",
    dice: "1d8",
    spell: true,
    classes: ["bard", "sorcerer", "warlock", "wizard"],
    referenceEdition: "5.5e",
  },
  tollthedead: {
    id: "tollthedead",
    name: "Toll the Dead",
    dice: "1d8 or 1d12",
    save: "wis",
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
    damageUsesAbility: false,
    spell: true,
    classes: ["warlock"],
  },
  firebolt: {
    id: "firebolt",
    name: "Fire Bolt",
    dice: "1d10",
    damageUsesAbility: false,
    spell: true,
    classes: ["sorcerer", "wizard"],
  },
  shockinggrasp: {
    id: "shockinggrasp",
    name: "Shocking Grasp",
    dice: "1d8",
    melee: true,
    damageUsesAbility: false,
    spell: true,
    classes: ["sorcerer"],
    info: "On a hit, the target can’t make opportunity attacks until its next turn starts.",
  },
  sorcerousburst: {
    id: "sorcerousburst",
    name: "Sorcerous Burst",
    dice: "1d8",
    ranged: true,
    damageUsesAbility: false,
    spell: true,
    classes: ["sorcerer"],
    info: "Choose acid, cold, fire, lightning, poison, psychic, or thunder damage. Each 8 lets you roll another d8, up to your CHA modifier in extra dice.",
  },
  sacredflame: {
    id: "sacredflame",
    name: "Sacred Flame",
    dice: "1d8",
    save: "dex",
    spell: true,
    classes: ["cleric"],
  },
  createbonfire: {
    id: "createbonfire",
    name: "Create Bonfire",
    dice: "1d8",
    save: "dex",
    spell: true,
    classes: ["druid", "wizard"],
  },
  poisonspray: {
    id: "poisonspray",
    name: "Poison Spray",
    dice: "1d12",
    legacySave: "con",
    ranged: true,
    damageUsesAbility: false,
    spell: true,
    classes: ["druid", "wizard"],
  },
  thornwhip: {
    id: "thornwhip",
    name: "Thorn Whip",
    dice: "1d6",
    melee: true,
    damageUsesAbility: false,
    spell: true,
    classes: ["druid"],
  },
  rayoffrost: {
    id: "rayoffrost",
    name: "Ray of Frost",
    dice: "1d8",
    ranged: true,
    damageUsesAbility: false,
    spell: true,
    classes: ["wizard"],
  },
  mindsliver: {
    id: "mindsliver",
    name: "Mind Sliver",
    dice: "1d6",
    save: "int",
    spell: true,
    classes: ["wizard"],
  },
  chilltouch: {
    id: "chilltouch",
    name: "Chill Touch",
    dice: "1d10",
    legacyDice: "1d8",
    damageUsesAbility: false,
    spell: true,
    classes: [],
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
    return ["crossbow", "rapier", "dualblades"];
  if (character.classId === "monk")
    return ["crossbow", ...Object.values(WEAPONS).filter((weapon) => weapon.monkWeapon).map(({ id }) => id)];
  if (character.classId === "sorcerer")
    return ["crossbow", "dagger", "spear"];
  const characterClass = CLASSES.find((c) => c.id === character.classId);
  if (characterClass.group === "Martials")
    return ["crossbow", "longsword", "rapier", "trident", "longbow", "greatsword"];
  return ["crossbow", "dagger"];
}

export function weaponsFor(character) {
  const options = physicalWeaponsFor(character);
  const { cantrips: innateCantrips } = ancestryMagicFor(character);
  for (const weapon of attackCantrips) {
    if (!supportsAttackCantrip(weapon, character.edition)) continue;
    const learnedByClass = weapon.classes.includes(character.classId) &&
      (character.cantrips?.includes(weapon.name) || character.extraCantrip === weapon.name);
    if (learnedByClass || innateCantrips.includes(weapon.name) || initiateAttackSlotFor(character, weapon) || isElfAttackCantrip(character, weapon))
      options.push(weapon.id);
  }
  return options;
}

export function attackOptionsFor(character) {
  const available = weaponsFor(character);
  const cantripClasses = [
    character.classId,
    ...(character.ancestry === "elf" ? ["wizard"] : []),
    ...originFeatSlotsFor(character).map(({ feat }) => INITIATE_CLASSES.get(character[feat])),
  ];
  const unlearned = attackCantrips.filter((weapon) =>
    !available.includes(weapon.id) &&
    supportsAttackCantrip(weapon, character.edition) &&
    weapon.classes.some((classId) => cantripClasses.includes(classId)),
  );
  return [
    ...available.map((id) => ({ id, disabled: false })),
    ...unlearned.map(({ id }) => ({ id, disabled: true })),
  ];
}
