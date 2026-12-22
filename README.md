# Character Forge

A small React + Vite character builder based on the supplied simplified D&D character table. Everything runs in the browser. No account or backend is required.

## Run locally

```sh
npm install
npm run dev
```

Open the Local URL printed in the terminal (normally `http://127.0.0.1:5173/dnd-character-builder/`).

```sh
npm run build   # production files in dist/
npm run preview # preview the production build
npm test        # character calculations and sheet combination checks
```

## GitHub Pages

The site is published at [atomopera.github.io/dnd-character-builder](https://atomopera.github.io/dnd-character-builder/).

The workflow in `.github/workflows/pages.yml` installs dependencies, runs the calculation checks, builds with Vite, and deploys `dist/` whenever `main` changes. GitHub Pages must use **GitHub Actions** as its source. The Vite base path is `/dnd-character-builder/` so JavaScript, CSS, and the icon load from the repository’s Pages URL.

## Included

- Name, level 1–2, and a rules selector with Simplified, 5.5e, and 5e. New characters start in Simplified. Saved characters keep their selected mode.
- Six ability modifiers with a +6 total check and maximum +3 each.
- All ten 2024 Player’s Handbook ancestries, a custom ancestry option, and the classes in the source.
- Current / maximum HP with decrement and increment arrows. Current HP saves, exports, and prints with the character. It cannot drop below 0 and can exceed the maximum for manual temporary-HP tracking. Changes to the maximum preserve the HP deficit or bonus.
- Weapon choices, shields, fighting styles, and wizard Mage Armor.
- Class spell selection, cantrip choices, and level-specific features.
- A live character sheet, automatic browser saving, JSON export, and a printable sheet (use the print dialog to save a PDF).
- A compact sheet with combined traits and features and spell effects beside the selected spell. Shared elf cantrips appear once; a cantrip used as the selected attack stays with that attack.
- Responsive layouts and keyboard-accessible controls.

## How source ambiguities are handled

The original pasted table is preserved in `SOURCE.txt`. The builder implements that simplified table, rather than claiming full official 5e or 2024 rules compliance.

- Only levels 1 and 2 are offered because later progression is not supplied.
- Level 1 HP uses the class's listed starting die + CON. Level 2 adds an average hit-die gain (half the die + 1) + CON. Dwarves add 1 HP per level. Total HP is at least the character's level. The Tough origin feat adds 2 HP per level. This average-gain assumption is disclosed in the interface.
- Druids use the same light armor as bards and warlocks: 12 + DEX. They can also equip a shield for +2 AC when using a one-handed weapon or spell attack.
- Spell dropdown counts follow the requested simplified builder: six for wizard, two for warlock, and four for bard, cleric and druid. Sorcerers can prepare two spells at level 1 and four at level 2. Each class has a compact spell list, with each selected spell appearing in only one dropdown.
- The spell counter saves which slots are used. Warlocks have one slot at level 1 and two at level 2. Wizards and sorcerers have two at level 1 and three at level 2. Wizard Arcane Recovery restores one expended slot after a short rest. Bards, clerics, and druids have two slots. Magic Initiate spell choices appear under “Spells from the origin feat”.
- Monk and Sorcerer class progression follows the 2024 rules in all builder modes. Monks add WIS to unarmored AC and use a d6 with unarmed strikes and Monk weapons. Sorcerers have four class cantrips at both levels and choose two Metamagic options at level 2. Focus Points and Sorcery Points are described in Traits & Features.
- Simplified uses the builder’s 5.5e options and gives Humans the Human origin feat. The 5e and 5.5e modes also offer a regular Origin feat. Regular feat choices are saved when switching to Simplified and restored when switching back.
- Ancestry Darkvision follows the 2024 rules in every mode: Dwarf and Orc 120 ft.; Aasimar, Dragonborn, Elf, Gnome, and Tiefling 60 ft. The builder uses a general Elf with an extra Wizard cantrip; it does not offer Drow or other Elf lineage variants.
- Every info icon opens an in-app dialog with a short explanation. “Read more ↗” inside each dialog opens an edition-specific Google rules search in a new tab. Spells, weapons, fighting styles, abilities, ancestry and class choices, traits, and feats share this behavior. Descriptions retain the supplied table’s simplified class rules; Origin feat descriptions use the 2024 rules.
- The ancestry picker includes all ten 2024 Player’s Handbook species. Dragonborn, Gnome, Goliath, and Tiefling save their lineage choice. Gnome and Tiefling can set a casting ability for their ancestry magic. Granted spells appear under Ancestry magic.
- Paladin and ranger spell names are not supplied, so their magic appears as a feature rather than an invented spell list.
- Attack proficiency is the table's fixed +2.
- Class cantrip slots start with the table's choices and can be changed independently. Their lists include the table's attack cantrips and a small set of utility options. Elf cantrips use the wizard list and exclude selected class cantrips. Existing saved single-cantrip choices migrate automatically.
- A class with an unused cantrip choice gets one extra class cantrip slot. The extra choice stays visible and selected when switching attacks.
- Rogue dual-wielding is combined into one attack and marked as using the bonus action. The source's +1d6 rogue damage is included in the summary.
- Each Magic Initiate feat stores a choice of INT, WIS, or CHA. It defaults to the character's class casting ability if listed, and otherwise uses the feat's spell list to set the default.
- **Weapon or learned cantrip** shows attack cantrips your character can learn as disabled options labeled **Learn first**. Learning one from your class, Elf ancestry, or Magic Initiate equips it using the casting ability of its source. True Strike is available in 5.5e and Simplified. Crossbow is the starting attack for every class and the fallback when an equipped cantrip stops being available.

Saved data stays in this browser's local storage under `character-forge-v1`. Export a JSON copy to keep a separate backup. Google Fonts provide DM Sans and Lora when online; system font fallbacks work offline.

## Project structure

- `src/main.jsx`: React interface, local persistence, print and export actions.
- `src/styles.css`: responsive design and print layout.
- `src/data.js`: class, ancestry, equipment, and spell options from the table.
- `src/cantrips.js`: small cantrip option lists and table defaults.
- `src/spells.js`: spell selector validation, saved-choice migration, and remaining options.
- `src/help.js`: quick rules summaries and edition-specific reference links.
- `src/model.js`: character validation and calculations.
- `src/model.test.js`: focused calculation tests.
- `src/sheet.js`: sheet presentation and rules for consolidating overlapping abilities.
- `src/sheet.test.js`: overlap regressions and exhaustive supported sheet choices, with representative free-text elf cantrips.

To change house rules or add later levels, edit the data and calculations together.

## Rules references

Ancestry senses and rules descriptions were checked against the [2024 Free Rules](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins) and [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf). Additional references: [Aasimar (2024)](https://roll20.net/compendium/dnd5e/Races%3AAasimar?expansion=32231&iframe=true) and [2024 Origin feats](https://www.dndbeyond.com/posts/1785-the-backgrounds-and-origin-feats-in-the-2024).

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Rules descriptions in this builder are abbreviated and adapted for the supplied table and supported levels.
