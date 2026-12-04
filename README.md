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

- Name, level 1–2, and a 5.5e / 5e source-notes selector.
- Six ability modifiers with a +6 total check and maximum +3 each.
- All five ancestry options and all ten classes in the source.
- Weapon choices, shields, fighting styles, and wizard Mage Armor.
- Class spell selection, cantrip choices, and level-specific features.
- One editable character sheet, with selection dialogs for character details, ancestry, class, abilities, equipment, spells, and adventure notes. There is no separate builder form.
- Dialog changes stay in a draft until **Save changes**. Cancel, Escape, the close button, or clicking outside dismisses them. Keyboard focus stays inside an open dialog and returns to the section when it closes.
- Automatic browser saving, JSON export, and a printable sheet (use the print dialog to save a PDF). Existing saved characters keep the same storage format.
- A compact sheet with combined traits and features, one proficiency-dice total with its sources, and spell effects beside the selected spell. Shared elf cantrips appear once; a cantrip used as the selected attack stays with that attack.
- Responsive layouts and keyboard-accessible controls.

## How source ambiguities are handled

The original pasted table is preserved in `SOURCE.txt`. The builder implements that simplified table, rather than claiming full official 5e or 2024 rules compliance.

- Only levels 1 and 2 are offered because later progression is not supplied.
- Level 1 HP uses the class's listed starting die + CON. Level 2 adds an average hit-die gain (half the die + 1) + CON. Dwarves add 1 HP per level. Total HP is at least the character's level. This average-gain assumption is disclosed in the interface.
- The druid's AC entry is ambiguous. AC stays unset until the player enters a base armor value; DEX and a shield are then added.
- The warlock list says “2 of 2” while naming four spells. Players choose two of those four.
- Paladin and ranger spell names are not supplied, so their magic appears as a feature rather than an invented spell list.
- Proficiency dice show only the extra dice specifically listed (human and rogue). Attack proficiency is the table's fixed +2.
- The table's selected cantrips are shown as given. Alternative damage cantrips are selectable, with a reminder to confirm the complete allowance with the DM.
- Rogue dual-wielding is combined into one attack and marked as using the bonus action. The source's +1d6 rogue damage is included in the summary.
- 5e edition notes remove the 5.5e True Strike weapon option. The table mixes editions in some features; those features retain their edition labels.

Saved data stays in this browser's local storage under `character-forge-v1`. Export a JSON copy to keep a separate backup. Google Fonts provide DM Sans and Lora when online; system font fallbacks work offline.

## Project structure

- `src/main.jsx`: editable character sheet, draft-based selection dialogs, local persistence, print and export actions.
- `src/Icon.jsx`: shared interface icons.
- `src/styles.css`: responsive design and print layout.
- `src/data.js`: class, ancestry, equipment, and spell options from the table.
- `src/model.js`: character validation and calculations.
- `src/model.test.js`: focused calculation tests.
- `src/sheet.js`: sheet presentation and rules for consolidating overlapping abilities.
- `src/sheet.test.js`: overlap regressions and exhaustive supported sheet choices, with representative free-text elf cantrips.

To change house rules or add later levels, edit the data and calculations together.

