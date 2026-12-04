import React, { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ABILITIES, ANCESTRIES, CLASSES, RITUAL_SPELLS, STYLES, WEAPONS, weaponsFor } from "./data.js";
import { STORAGE_KEY, DEFAULT_CHARACTER, signed, normaliseCharacter, calculate, hasStyle, canShield } from "./model.js";
import { summariseSheet } from "./sheet.js";
import Icon from "./Icon.jsx";
import "./styles.css";

function SpellName({ name }) {
  return <span>{name}{RITUAL_SPELLS.includes(name) && <> <span className="ritual-tag">Ritual</span></>}</span>;
}

function EditButton({ label, onClick, children = "Edit" }) {
  return <button type="button" className="edit-button" aria-label={label} onClick={onClick}><Icon name="edit" size={15} />{children}</button>;
}

function SheetSection({ title, icon, action, className = "", children }) {
  return <section className={`sheet-section ${className}`}><div className="section-heading"><h2><Icon name={icon} size={19} />{title}</h2>{action}</div>{children}</section>;
}

function ItemList({ items }) {
  return <ul className="sheet-list">{items.map(item => <li key={item.id}><SpellName name={item.text} />{item.detail && <span className="sheet-item-detail"> · {item.detail}</span>}</li>)}</ul>;
}

// Native dialogs contain focus and make the rest of the page inert. Changes
// stay in a separate draft until saved; Escape and dismissal discard them.
function EditorDialog({ title, description, onClose, onSave, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const outsidePointer = useRef(false);
  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  function isOutside(event) {
    const rect = dialogRef.current.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }
  function containTab(event) {
    if (event.key !== "Tab") return;
    const controls = [...dialogRef.current.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex='0']")].filter(element => element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first) return;
    if (event.shiftKey && (document.activeElement === first || document.activeElement.tabIndex < 0)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  return <dialog ref={dialogRef} className="editor-dialog" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
    onKeyDown={containTab}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onPointerDown={event => { outsidePointer.current = isOutside(event); }}
    onClick={event => { if (outsidePointer.current && isOutside(event)) onClose(); }}>
    <form className="dialog-shell" onSubmit={event => { event.preventDefault(); onSave?.(); }}>
      <header className="dialog-header"><div><h2 id={titleId} tabIndex={-1} autoFocus>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" size={21} /></button></header>
      <div className="dialog-body">{children}</div>
      <footer className="dialog-footer">{onSave ? <><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">Save changes</button></> : <button type="button" className="primary-button" onClick={onClose}>Done</button>}</footer>
    </form>
  </dialog>;
}

function ChoiceCard({ name, value, checked, onChange, icon, title, detail, children }) {
  return <label className={`choice-card ${checked ? "selected" : ""}`}><input type="radio" name={name} value={value} checked={checked} onChange={onChange} />{icon && <Icon name={icon} size={23} />}<span className="choice-copy"><strong>{title}</strong>{detail && <span>{detail}</span>}{children}</span><span className="radio-mark">{checked && <span />}</span></label>;
}

function AncestryEditor({ draft, update }) {
  return <><fieldset><legend className="sr-only">Ancestry</legend><div className="choice-grid">{ANCESTRIES.map(ancestry => <ChoiceCard key={ancestry.id} name="ancestry" value={ancestry.id} checked={draft.ancestry === ancestry.id} onChange={() => update({ ancestry: ancestry.id })} icon={ancestry.icon} title={ancestry.name} detail={ancestry.benefit} />)}</div></fieldset>
    {draft.ancestry === "other" && <label className="field-label">Your ancestry<input value={draft.otherAncestry} maxLength={120} placeholder="A name for your roots" onChange={event => update({ otherAncestry: event.target.value })} /></label>}
    {draft.ancestry === "elf" && <label className="field-label">Extra elf cantrip<input value={draft.elfCantrip} maxLength={120} placeholder="Choose a cantrip with your DM" onChange={event => update({ elfCantrip: event.target.value })} /></label>}
  </>;
}

function AbilityEditor({ draft, update }) {
  const total = calculate(draft).total;
  return <><div className={`ability-budget ${total === 6 ? "valid" : "invalid"}`} role="status"><strong>{signed(total)} <span>/ +6 assigned</span></strong><span>{total === 6 ? "All points assigned." : total < 6 ? `Assign ${6 - total} more ${6 - total === 1 ? "point" : "points"}.` : `Remove ${total - 6} ${total - 6 === 1 ? "point" : "points"}.`}</span></div>
    <div className="ability-editor-grid">{ABILITIES.map(ability => <div className="ability-card" key={ability.id}><span className="ability-short">{ability.short}</span><h3>{ability.name}</h3><p>{ability.description}</p><div className="ability-stepper"><button type="button" className="icon-button" aria-label={`Decrease ${ability.name}`} disabled={draft.abilities[ability.id] <= -9} onClick={() => update({ abilities: { ...draft.abilities, [ability.id]: draft.abilities[ability.id] - 1 } })}><Icon name="minus" size={18} /></button><output aria-label={`${ability.name} modifier`}>{signed(draft.abilities[ability.id])}</output><button type="button" className="icon-button" aria-label={`Increase ${ability.name}`} disabled={draft.abilities[ability.id] >= 3} onClick={() => update({ abilities: { ...draft.abilities, [ability.id]: draft.abilities[ability.id] + 1 } })}><Icon name="plus" size={18} /></button></div></div>)}</div><p className="field-help">These are ability bonuses and penalties, with a maximum of +3 each. You can save an unfinished spread and return to it.</p></>;
}

function ClassEditor({ draft, update }) {
  const selected = CLASSES.find(item => item.id === draft.classId);
  const [group, setGroup] = useState(selected.group);
  function chooseClass(classId) {
    if (classId === draft.classId) return;
    const nextClass = CLASSES.find(item => item.id === classId);
    update({ classId, spells: [], weapon: weaponsFor({ ...draft, classId })[nextClass.group === "Casters" ? 1 : 0], shield: false, cantrip: nextClass.cantrips?.[0] || "" });
  }
  return <><div className="class-tabs" role="group" aria-label="Class category">{["Martials", "Casters"].map(item => <button key={item} type="button" aria-pressed={group === item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}><Icon name={item === "Martials" ? "swords" : "sparkles"} size={17} />{item}</button>)}</div><fieldset><legend className="sr-only">Class</legend><div className="choice-grid">{CLASSES.filter(item => item.group === group).map(item => <ChoiceCard key={item.id} name="class" value={item.id} checked={draft.classId === item.id} onChange={() => chooseClass(item.id)} icon={item.icon} title={item.name} detail={item.description}><small>{item.focus} · {item.hp} + CON starting HP</small></ChoiceCard>)}</div></fieldset><div className="selection-note"><strong>{selected.name}</strong><p>Choosing a different class resets your attack, shield, and spell choices.</p></div><FeatureProgression characterClass={selected} level={draft.level} /></>;
}

function FeatureProgression({ characterClass, level }) {
  if (!characterClass.features.length) return null;
  return <details className="feature-details"><summary>Class features & level progression<Icon name="chevron" size={16} /></summary><ul>{characterClass.features.map((feature, index) => <li className={feature.level > level ? "upcoming" : ""} key={index}><span className="feature-level">Level {feature.level}</span><span>{feature.text}{feature.level > level && <small>Unlocks next level</small>}</span></li>)}</ul></details>;
}

function EquipmentEditor({ draft, update }) {
  const stats = calculate(draft);
  const shieldClass = ["barbarian", "fighter", "paladin", "ranger", "cleric", "druid"].includes(draft.classId);
  return <><fieldset><legend>Weapon or attack</legend><div className="choice-grid">{weaponsFor(draft).map(key => { const weapon = WEAPONS[key]; const ability = weapon.ability === "casting" ? stats.characterClass.casting : weapon.ability; return <ChoiceCard key={key} name="weapon" value={key} checked={draft.weapon === key} onChange={() => update({ weapon: key })} icon={weapon.spell ? "sparkles" : weapon.ranged ? "bow" : "swords"} title={weapon.name} detail={`${weapon.dice}${weapon.save ? " · WIS save" : ` · ${ability.toUpperCase()}`}${weapon.twoHanded ? " · Two-handed" : ""}`} />; })}</div></fieldset>
    {hasStyle(draft) && <fieldset><legend>Fighting style</legend><div className="style-options">{STYLES.map(style => <ChoiceCard key={style.id} name="style" value={style.id} checked={draft.style === style.id} onChange={() => update({ style: style.id })} title={style.name} detail={style.description} />)}</div></fieldset>}
    {shieldClass && <label className={`toggle-label ${!canShield(draft) ? "disabled" : ""}`}><input type="checkbox" checked={draft.shield} disabled={!canShield(draft)} onChange={event => update({ shield: event.target.checked })} /><span><strong>Equip a shield</strong><small>{canShield(draft) ? "+2 armor class" : "Requires a free hand"}</small></span></label>}
    {draft.classId === "wizard" && <label className="toggle-label"><input type="checkbox" checked={draft.mageArmor} onChange={event => update({ mageArmor: event.target.checked })} /><span><strong>Mage Armor active</strong><small>AC becomes 13 + DEX</small></span></label>}
    {draft.classId === "druid" && <label className="field-label">Armor base (confirm with your DM)<input aria-label="Armor base (confirm with your DM)" aria-describedby="armor-help" type="number" min="0" max="30" value={draft.druidArmor} placeholder="Source AC is unclear" onChange={event => update({ druidArmor: event.target.value })} /><span id="armor-help" className="field-help">DEX and a shield are added automatically. The original table’s “2 + DEX” needs clarification.</span></label>}
    {draft.weapon === "dualblades" && <p className="inline-note">Both attacks are combined into 2d6 + DEX. This uses your bonus action.</p>}
    {draft.weapon === "tollthedead" && <p className="inline-note">The table offers 1d8 / 1d12. The sheet shows 1d12; the target makes a WIS save.</p>}
    {["firebolt", "eldritchblast", "truestrike"].includes(draft.weapon) && <p className="inline-note">This is your selected damage option. Confirm your complete cantrip allowance with your DM.</p>}
    <div className="equipment-preview" aria-live="polite"><span>Armor class<strong>{stats.ac ?? "—"}</strong></span><span>{stats.weapon.save ? "Attack type" : "Attack bonus"}<strong>{stats.weapon.save ? "WIS save" : `D20 ${signed(stats.attack)}`}</strong></span><span>Damage<strong>{stats.damage}</strong></span></div></>;
}

function MagicEditor({ draft, update }) {
  const currentClass = CLASSES.find(item => item.id === draft.classId);
  function toggleSpell(spell) { const selected = draft.spells.includes(spell); if (!selected && draft.spells.length >= currentClass.spellCount) return; update({ spells: selected ? draft.spells.filter(item => item !== spell) : [...draft.spells, spell] }); }
  return <>{currentClass.cantrips && <fieldset><legend>Cantrips</legend>{currentClass.chooseCantrip ? <div className="choice-grid">{currentClass.cantrips.map(cantrip => <ChoiceCard key={cantrip} name="cantrip" value={cantrip} checked={draft.cantrip === cantrip} onChange={() => update({ cantrip })} icon="sparkles" title={cantrip} />)}</div> : <p className="included-cantrips">{currentClass.cantrips.join(" · ")}</p>}</fieldset>}
    {draft.ancestry === "elf" && <label className="field-label">Extra elf cantrip<input value={draft.elfCantrip} maxLength={120} placeholder="Choose a cantrip with your DM" onChange={event => update({ elfCantrip: event.target.value })} /></label>}
    {currentClass.spells && <fieldset><legend className="spell-legend">Spells <span className={`points-badge ${draft.spells.length === currentClass.spellCount ? "valid" : ""}`} aria-live="polite">{draft.spells.length} / {currentClass.spellCount} selected</span></legend><div className="spell-grid">{currentClass.spells.map(spell => { const checked = draft.spells.includes(spell); const disabled = !checked && draft.spells.length >= currentClass.spellCount; return <label key={spell} className={`spell-choice ${checked ? "selected" : ""} ${disabled ? "disabled" : ""}`}><input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggleSpell(spell)} /><SpellName name={spell} /></label>; })}</div><p className="field-help">Choose {currentClass.spellCount} spells. Uncheck a spell to swap it for another.</p></fieldset>}
    {!currentClass.spells && draft.ancestry !== "elf" && <p className="field-help">This class has no spell choices in the supplied table.</p>}</>;
}

function CharacterEditor({ section, character, onClose, onSave }) {
  const [draft, setDraft] = useState(() => normaliseCharacter(character));
  const update = patch => setDraft(previous => normaliseCharacter({ ...previous, ...patch }));
  const titles = { identity: "Character details", ancestry: "Choose an ancestry", abilities: "Ability modifiers", class: "Choose a class", equipment: "Attack & equipment", magic: "Magic & spells", notes: "Adventure notes" };
  const descriptions = { identity: "A name and a level for your next adventure.", ancestry: "Choose your roots and the traits that come with them.", abilities: "Assign bonuses and penalties totalling +6. Maximum +3 each.", class: "Find your calling. Your sheet takes care of the numbers.", equipment: "Choose how you fight and what keeps you standing.", magic: "Choose the magic you bring to the table.", notes: "Keep the details you want beside you at the table." };
  return <EditorDialog title={titles[section]} description={descriptions[section]} onClose={onClose} onSave={() => onSave(draft)}>
    {section === "identity" && <div className="identity-fields"><label className="field-label">Character name<input value={draft.name} maxLength={120} autoComplete="off" placeholder="What will they call you?" onChange={event => update({ name: event.target.value })} /></label><label className="field-label">Level<div className="select-wrap"><select aria-label="Level" value={draft.level} onChange={event => update({ level: Number(event.target.value) })}><option value="1">Level 1</option><option value="2">Level 2</option></select><Icon name="chevron" size={17} /></div></label></div>}
    {section === "ancestry" && <AncestryEditor draft={draft} update={update} />}
    {section === "abilities" && <AbilityEditor draft={draft} update={update} />}
    {section === "class" && <ClassEditor draft={draft} update={update} />}
    {section === "equipment" && <EquipmentEditor draft={draft} update={update} />}
    {section === "magic" && <MagicEditor draft={draft} update={update} />}
    {section === "notes" && <label className="field-label">Notes<textarea aria-label="Notes" aria-describedby="notes-help" value={draft.notes} maxLength={4000} rows={8} placeholder="Personality, backstory, a promise to keep…" onChange={event => update({ notes: event.target.value })} /><span id="notes-help" className="field-help">{draft.notes.length} / 4,000 characters</span></label>}
  </EditorDialog>;
}

function RulesDialog({ characterClass, edition, onClose, onSave }) {
  const [draftEdition, setDraftEdition] = useState(edition);
  return <EditorDialog title="Rules & source notes" onClose={onClose} onSave={() => onSave(draftEdition)}><fieldset><legend>Rules edition</legend><div className="choice-grid">{["5.5e", "5e"].map(value => <ChoiceCard key={value} name="edition" value={value} checked={draftEdition === value} onChange={() => setDraftEdition(value)} title={value} />)}</div></fieldset><div className="rules-copy"><p>This builder follows your simplified table, including its selected weapons and fixed +2 attack proficiency. It covers levels 1 and 2.</p><p>Ability values are bonuses, not raw scores. They must total +6, with a maximum of +3 each. The lowest mathematically possible value in a valid spread is −9. Hit points have a minimum of one per level.</p><p><strong>Level 2 HP:</strong> the table mostly gives starting HP. This builder adds the average hit-die gain (half the class’s starting die + 1) and CON at level 2, plus the dwarf bonus. Confirm this assumption with your DM.</p><p><strong>Equipment:</strong> two-handed weapons disable shields. Medium armor uses 13 + DEX (maximum +2). Fighting-style bonuses apply to matching attacks.</p><p><strong>Spell choices:</strong> the table’s warlock list says “2 of 2” but names four spells; choose two of the four here. Paladin and ranger spell names are not supplied. An elf’s extra cantrip is a free-text choice.</p>{characterClass.legacy && <p><strong>{characterClass.name} source notes:</strong> {characterClass.legacy}</p>}<p><strong>At the table:</strong> check abilities against DC and attacks against AC. Roll D20 + the relevant ability when there is time pressure, specific training is needed, or failure has a real consequence. With enough time and resources, assume success.</p></div></EditorDialog>;
}

function App() {
  const [character, setCharacter] = useState(() => { try { return normaliseCharacter(JSON.parse(localStorage.getItem(STORAGE_KEY)) || DEFAULT_CHARACTER); } catch { return normaliseCharacter(DEFAULT_CHARACTER); } });
  const [editor, setEditor] = useState(null);
  const [saveStatus, setSaveStatus] = useState("Saved on this device");
  const [notice, setNotice] = useState("");
  const stats = calculate(character);
  const sections = summariseSheet(character, stats);
  const traits = sections.find(section => section.id === "traits")?.items ?? [];
  const equipment = sections.find(section => section.id === "equipment")?.items ?? [];
  const magic = sections.find(section => section.id === "magic")?.items ?? [];
  const hasMagic = Boolean(stats.characterClass.spells || character.ancestry === "elf" || magic.length);
  const ancestryName = character.ancestry === "other" ? character.otherAncestry || "Other ancestry" : stats.ancestry.name;
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(character)); setSaveStatus("Saved on this device"); } catch { setSaveStatus("Browser saving unavailable"); } }, [character]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(""), 4000); return () => clearTimeout(timer); }, [notice]);
  function saveCharacter(next) { setCharacter(normaliseCharacter(next)); setEditor(null); }
  function exportCharacter() {
    const data = { ...character, summary: { hp: stats.hp, ac: stats.ac, attack: stats.weapon.save ? "WIS save" : `d20 ${signed(stats.attack)}`, damage: stats.damage }, rules: "Simplified user-provided table; levels 1–2. Level 2 HP uses average hit-die gain. Druid AC requires a manual base." };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url;
    anchor.download = `${(character.name.trim() || "my-character").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-character"}.json`;
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice("Character exported.");
  }
  function completeNextStep() {
    if (!character.name.trim()) setEditor("identity");
    else if (stats.total !== 6) setEditor("abilities");
    else if ((character.ancestry === "other" && !character.otherAncestry.trim()) || (character.ancestry === "elf" && !character.elfCantrip.trim())) setEditor("ancestry");
    else if (stats.characterClass.spellCount && character.spells.length !== stats.characterClass.spellCount) setEditor("magic");
    else if (stats.ac === null) setEditor("equipment");
  }
  return <><main className="page-shell" id="top">
    <div className="workspace-bar"><div className="save-status" role="status"><Icon name={saveStatus === "Saved on this device" ? "check" : "info"} size={16} />{saveStatus}</div><div className="sheet-actions"><button type="button" className="toolbar-button" onClick={() => window.print()}><Icon name="print" size={17} />Print</button><button type="button" className="toolbar-button" onClick={exportCharacter}><Icon name="download" size={17} />Export</button></div></div>
    <article className="character-sheet" aria-label="Your character sheet">
      <div className="sheet-topline"><span>YOUR CHARACTER SHEET</span><span className="sheet-hint">Select a section to make it yours</span><Icon name="dice" size={24} /></div>
      <header className="sheet-identity"><span className="sheet-emblem"><Icon name={stats.characterClass.icon} size={36} /></span><div className="sheet-name"><h1 aria-label={character.name.trim() || "Your next legend"}><button type="button" className="name-button" aria-label="Edit character name and level" onClick={() => setEditor("identity")}>{character.name.trim() || "Your next legend"}<Icon name="edit" size={18} /></button></h1><span className="identity-subtitle">{ancestryName} · {stats.characterClass.name}</span></div><button type="button" className="level-button" aria-label={`Edit level, currently level ${character.level}`} onClick={() => setEditor("identity")}><span>LEVEL</span><strong>{character.level}</strong><Icon name="edit" size={14} /></button></header>
      <div className="identity-choices"><button type="button" aria-label={`Change ancestry, currently ${ancestryName}`} onClick={() => setEditor("ancestry")}><Icon name={stats.ancestry.icon} size={22} /><span><small>Ancestry</small><strong>{ancestryName}</strong></span><Icon name="edit" size={16} className="choice-edit" /></button><button type="button" aria-label={`Change class, currently ${stats.characterClass.name}`} onClick={() => setEditor("class")}><Icon name={stats.characterClass.icon} size={22} /><span><small>Class</small><strong>{stats.characterClass.name}</strong></span><Icon name="edit" size={16} className="choice-edit" /></button></div>
      <div className="sheet-stats" aria-label="Character stats">{[
        { label: "Hit points", icon: "heart", value: stats.hp, suffix: "HP", editor: "abilities" },
        { label: "Armor class", icon: "shield", value: stats.ac ?? "—", suffix: "AC", editor: "equipment" },
        { label: stats.weapon.save ? "Attack type" : "Attack bonus", icon: "swords", value: stats.weapon.save ? "WIS save" : `D20 ${signed(stats.attack)}`, editor: "equipment", compact: true },
        { label: "Damage", icon: "sparkles", value: stats.damage, editor: "equipment", compact: true },
      ].map(stat => <button type="button" key={stat.label} aria-label={`${stat.label}: ${stat.value}${stat.suffix ? ` ${stat.suffix}` : ""}. Edit ${stat.editor}`} onClick={() => setEditor(stat.editor)}><span className="stat-label"><Icon name={stat.icon} size={16} />{stat.label}</span><strong className={stat.compact ? "compact-stat" : ""}>{stat.value}{stat.suffix && <small>{stat.suffix}</small>}</strong></button>)}</div>
      <SheetSection title="Ability modifiers" icon="dice" className="abilities-section" action={<EditButton label="Edit ability modifiers" onClick={() => setEditor("abilities")} />}><div className="sheet-abilities">{ABILITIES.map(ability => <button type="button" key={ability.id} aria-label={`Edit ${ability.name}, currently ${signed(character.abilities[ability.id])}`} onClick={() => setEditor("abilities")}><span>{ability.short}</span><strong>{signed(character.abilities[ability.id])}</strong><small>{ability.name}</small></button>)}</div>{stats.total !== 6 && <p className="ability-warning">Ability modifiers total {signed(stats.total)}. They need to total +6.</p>}</SheetSection>
      <div className="sheet-content-grid">
        <SheetSection title="Traits & features" icon="leaf" action={<EditButton label="Edit class and features" onClick={() => setEditor("class")} />}><ItemList items={traits} /></SheetSection>
        <SheetSection title="Attack & equipment" icon="swords" action={<EditButton label="Edit attack and equipment" onClick={() => setEditor("equipment")} />}><ItemList items={equipment} /></SheetSection>
        {hasMagic && <SheetSection title="Magic & spells" icon="sparkles" className="magic-section" action={<EditButton label="Choose magic and spells" onClick={() => setEditor("magic")}>Choose</EditButton>}>{magic.length > 0 && <ItemList items={magic} />}{stats.characterClass.spellCount && character.spells.length < stats.characterClass.spellCount ? <button type="button" className="empty-action" onClick={() => setEditor("magic")}><Icon name="plus" size={17} />Choose {stats.characterClass.spellCount - character.spells.length} more {stats.characterClass.spellCount - character.spells.length === 1 ? "spell" : "spells"}</button> : null}{character.ancestry === "elf" && !character.elfCantrip.trim() && <button type="button" className="empty-action" onClick={() => setEditor("magic")}><Icon name="plus" size={17} />Choose your elf cantrip</button>}</SheetSection>}
        <SheetSection title="Adventure notes" icon="book" className={`notes-section ${character.notes.trim() ? "has-notes" : ""}`} action={<EditButton label="Edit adventure notes" onClick={() => setEditor("notes")} />}>{character.notes.trim() ? <p className="adventure-notes">{character.notes}</p> : <button type="button" className="empty-action" onClick={() => setEditor("notes")}><Icon name="plus" size={17} />Add a backstory, a reminder, a little character.</button>}</SheetSection>
      </div>
      <div className={`sheet-readiness ${stats.missing.length ? "" : "ready"}`}><Icon name={stats.missing.length ? "info" : "check"} size={18} />{stats.missing.length ? <button type="button" onClick={completeNextStep}>{stats.missing[0]}.<span> {stats.missing.length > 1 ? `${stats.missing.length} things left to finish` : "Finish your character"}</span></button> : <p>Ready for adventure. Your story starts here.</p>}</div>
      <footer className="sheet-footer"><button type="button" className="text-button" onClick={() => setEditor("rules")}><Icon name="info" size={16} />{character.edition} · Rules & source notes</button><span className="print-footnote">{character.edition} · Simplified rules from your table</span>{character.level === 2 && <span className="hp-footnote">Level 2 HP uses average hit-die gain.</span>}<button type="button" className="text-button reset-button" onClick={() => setEditor("reset")}><Icon name="reset" size={15} />Start fresh</button></footer>
    </article>
  </main>
  {editor && !["rules", "reset"].includes(editor) && <CharacterEditor key={editor} section={editor} character={character} onClose={() => setEditor(null)} onSave={saveCharacter} />}
  {editor === "rules" && <RulesDialog characterClass={stats.characterClass} edition={character.edition} onClose={() => setEditor(null)} onSave={edition => saveCharacter({ ...character, edition })} />}
  {editor === "reset" && <EditorDialog title="Start a new character?" description="This replaces the character saved on this device. Export a copy first if you want to keep it." onClose={() => setEditor(null)}><div className="reset-actions"><button type="button" className="secondary-button" onClick={exportCharacter}><Icon name="download" size={17} />Export current character</button><button type="button" className="primary-button" onClick={() => { saveCharacter(DEFAULT_CHARACTER); setNotice("A fresh page for a new adventure."); }}>Start fresh</button></div></EditorDialog>}
  {notice && <div role="status" className="toast"><Icon name="check" size={17} />{notice}</div>}
  </>;
}

createRoot(document.getElementById("root")).render(<App />);

