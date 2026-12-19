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
- All five ancestry options and all ten classes in the source.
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
- Spell dropdown counts follow the requested simplified builder: six for wizard, two for warlock, and four for bard, cleric and druid. Each uses the existing small class list and excludes spells selected in another dropdown. Existing saved selections are retained; empty selectors can be cleared with “Choose a spell”.
- The spell counter has independent, saved checkboxes: three for wizard and two for every other caster at level 1. Magic Initiate spell choices appear under “Spells from the origin feat”.
- Simplified uses the builder’s 5.5e options and gives Humans the Human origin feat. The 5e and 5.5e modes also offer a regular Origin feat. Regular feat choices are saved when switching to Simplified and restored when switching back.
- Paladin and ranger spell names are not supplied, so their magic appears as a feature rather than an invented spell list.
- Attack proficiency is the table's fixed +2.
- Class cantrip slots start with the table's choices and can be changed independently. Their lists include the table's attack cantrips and a small set of utility options. Elf cantrips use the wizard list and exclude selected class cantrips. Existing saved single-cantrip choices migrate automatically.
- A class with an unused cantrip choice gets one extra class cantrip slot. The extra choice stays visible and selected when switching attacks.
- Rogue dual-wielding is combined into one attack and marked as using the bonus action. The source's +1d6 rogue damage is included in the summary.
- Each Magic Initiate feat stores a choice of INT, WIS, or CHA. It defaults to the character's class casting ability if listed, and otherwise uses the feat's spell list to set the default.
- Attack cantrips appear in **Weapon or attack** once selected in a class, Elf, or active Magic Initiate cantrip picker. They use the casting ability of their source. True Strike is available in 5.5e and Simplified. When an equipped cantrip stops being available, the builder equips the first physical weapon on the class list.

Saved data stays in this browser's local storage under `character-forge-v1`. Export a JSON copy to keep a separate backup. Google Fonts provide DM Sans and Lora when online; system font fallbacks work offline.

## Project structure

- `src/main.jsx`: React interface, local persistence, print and export actions.
- `src/styles.css`: responsive design and print layout.
- `src/data.js`: class, ancestry, equipment, and spell options from the table.
- `src/cantrips.js`: small cantrip option lists and table defaults.
- `src/spells.js`: spell selector validation, saved-choice migration, and remaining options.
- `src/model.js`: character validation and calculations.
- `src/model.test.js`: focused calculation tests.
- `src/sheet.js`: sheet presentation and rules for consolidating overlapping abilities.
- `src/sheet.test.js`: overlap regressions and exhaustive supported sheet choices, with representative free-text elf cantrips.

To change house rules or add later levels, edit the data and calculations together.
