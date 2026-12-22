import React, {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ABILITIES,
  ANCESTRIES,
  CLASSES,
  INITIATE_CASTING_ABILITIES,
  METAMAGIC_INFO,
  METAMAGIC_OPTIONS,
  ORIGIN_FEAT_INFO,
  ORIGIN_FEATS,
  RITUAL_SPELLS,
  RULES_MODES,
  STYLES,
  WEAPONS,
  attackOptionsFor,
  originFeatSlotsFor,
} from "./data.js";
import {
  initiateLists,
  STORAGE_KEY,
  DEFAULT_CHARACTER,
  NOTES_MAX_LENGTH,
  signed,
  normaliseCharacter,
  updateCharacter,
  calculate,
  hasMetamagic,
  hasStyle,
  canShield,
} from "./model.js";
import { summariseSheet } from "./sheet.js";
import { referenceUrlFor, summaryFor } from "./help.js";
import { spellChoicesFor } from "./spells.js";
import {
  cantripChoicesFor,
  defaultCantripsFor,
  elfCantripsFor,
  extraCantripChoicesFor,
  hasExtraCantripSlot,
} from "./cantrips.js";
import "./styles.css";

const RulesEditionContext = createContext(
  RULES_MODES[DEFAULT_CHARACTER.edition].referenceEdition,
);
const RULES_OPTIONS = Object.entries(RULES_MODES).map(([value, { name }]) => ({
  value,
  name,
  searchName: value === "simplified" ? "Simplified rules" : "Rules",
}));
const INITIATE_ABILITY_OPTIONS = ABILITIES.filter(({ id }) =>
  INITIATE_CASTING_ABILITIES.includes(id),
).map(({ id, name }) => ({
  id,
  name,
  searchName: `Magic Initiate ${name} spellcasting ability`,
}));
const ATTACK_LABEL = "Weapon or learned cantrip";

function SpellName({ name }) {
  return (
    <span className="spell-name">
      <span className="spell-name-text">{name}</span>
      {RITUAL_SPELLS.includes(name) && (
        <>
          {" "}
          <span className="ritual-tag">Ritual</span>
        </>
      )}
    </span>
  );
}

function Icon({ name = "sparkles", size = 22, ...props }) {
  const paths = {
    dice: (
      <>
        <path d="m12 2 9 5.5v10L12 23l-9-5.5v-10Z" />
        <path d="m12 2-5 10 5 11 5-11ZM3 7.5 17 12l4 5.5M21 7.5 7 12l-4 5.5m4-5.5h10" />
      </>
    ),
    swords: (
      <>
        <path d="m4 3 3 1 12 14m-4 3 6-6M20 3l-3 1-4 5M4 21l5-5m-6-1 6 6M4 3l1 5 10 10m5-15-1 5-3 3" />
      </>
    ),
    axe: (
      <>
        <path d="m5 21 10-14m-4-4c3-2 7-1 9 2l-5 7c-2-3-5-4-8-3Z" />
        <path d="m4 19 3 2" />
      </>
    ),
    shield: (
      <>
        <path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6Z" />
        <path d="M12 7v10M8 11h8" />
      </>
    ),
    bow: (
      <>
        <path d="M5 3c16 1 16 17 0 18L15 11ZM3 14 20 3m-5 0h5v5" />
      </>
    ),
    wind: (
      <path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 16h5a3 3 0 1 1-3 3" />
    ),
    dagger: (
      <>
        <path d="m19 3 2 1-8 12-4-3Zm-8 12-5 6M5 13l10 7M4 19l3 3" />
      </>
    ),
    music: (
      <>
        <path d="M9 17V5l11-2v12M9 9l11-2" />
        <ellipse cx="6" cy="18" rx="3" ry="2.5" />
        <ellipse cx="17" cy="16" rx="3" ry="2.5" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    leaf: (
      <>
        <path d="M20 3C7 2 2 8 5 15c3 7 15 3 15-12Z" />
        <path d="m3 22 13-14M8 16l1-6m3 2h5" />
      </>
    ),
    flame: (
      <path d="M13 2c1 7-4 7-3 12 2-1 3-3 3-5 6 4 8 7 5 11-3 4-11 3-13-1C1 12 8 10 6 6c3 1 3 3 3 3s4-3 4-7Z" />
    ),
    book: (
      <>
        <path d="M12 6C9 3 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" />
        <path d="M5 8c2 0 3 .5 4 1m-4 3c2 0 3 .5 4 1m6-4c1-.5 2-1 4-1m-4 5c1-.5 2-1 4-1" />
      </>
    ),
    mountain: (
      <>
        <path d="m2 20 7-15 5 8 3-5 5 12ZM6 11l3 2 3-3" />
      </>
    ),
    clover: (
      <>
        <path d="M12 12C1 12 3 2 8 4c2-5 8-1 4 8Zm0 0c0-11 10-9 8-4 5 2 1 8-8 4Zm0 0c11 0 9 10 4 8-2 5-8 1-4-8Z" />
        <path d="m12 12-8 9" />
      </>
    ),
    sparkles: (
      <>
        <path d="m13 3 2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5ZM4 2v5M1.5 4.5h5M4 18v4m-2-2h4" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    triangleUp: <path d="m12 5 8 14H4Z" fill="currentColor" stroke="none" />,
    triangleDown: (
      <path d="m4 5 8 14 8-14Z" fill="currentColor" stroke="none" />
    ),
    print: (
      <>
        <path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v8H6Z" />
        <path d="M17 11h1" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" />
      </>
    ),
    reset: (
      <>
        <path d="M4 10a8 8 0 1 1 0 6M4 4v6h6" />
      </>
    ),
    heart: <path d="M12 21 3.5 13C-3 6 7 0 12 7c5-7 15-1 8.5 6Z" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v.5" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    chevronLeft: <path d="m15 6-6 6 6 6" />,
    chevronRight: <path d="m9 6 6 6-6 6" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.sparkles}
    </svg>
  );
}

function Section({ icon, title, description, aside, children } = {}) {
  const hasText = Boolean(title || description);
  const hasMainHeading = Boolean(icon || hasText);
  const hasHeading = hasMainHeading || Boolean(aside);

  return (
    <section className="form-section">
      {hasHeading && (
        <div className="section-heading">
          {hasMainHeading && (
            <div className="section-heading-main">
              {icon && (
                <span className="section-icon">
                  <Icon name={icon} size={20} />
                </span>
              )}
              {hasText && (
                <div>
                  {title && <h2>{title}</h2>}
                  {description && <p>{description}</p>}
                </div>
              )}
            </div>
          )}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

function ClassChoiceDetails({ characterClass }) {
  if (!characterClass?.hp) return null;

  return (
    <span className="choice-option-meta">
      <span>{characterClass.hp} + CON starting HP</span>
    </span>
  );
}

function ReferenceInfo({ name, info, referenceName = name }) {
  const edition = useContext(RulesEditionContext);
  if (!name) return null;

  return (
    <InfoDialog title={name} referenceName={referenceName}>
      <p>{info ?? summaryFor(name, edition)}</p>
    </InfoDialog>
  );
}

function InfoDialog({
  title,
  buttonLabel = `View ${title} details`,
  referenceName = title,
  children,
}) {
  const dialog = useRef(null);
  const titleId = useId();
  const edition = useContext(RulesEditionContext);

  return (
    <>
      <button
        type="button"
        className="info-control info-dialog-trigger"
        aria-label={buttonLabel}
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        <Icon name="info" size={18} />
      </button>
      <dialog ref={dialog} className="info-dialog" aria-labelledby={titleId}>
        <div className="info-dialog-heading">
          <h2 id={titleId}>{title}</h2>
          <form method="dialog">
            <button type="submit" aria-label="Close dialog">X</button>
          </form>
        </div>
        {children}
        <a
          className="info-dialog-reference"
          href={referenceUrlFor(referenceName, edition)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Read more about ${referenceName} (opens in a new tab)`}
        >
          Read more <span aria-hidden="true">↗</span>
        </a>
      </dialog>
    </>
  );
}

function AbilityInfo({ ability }) {
  return (
    <InfoDialog
      title={ability.name}
      buttonLabel={`View ${ability.name} skills`}
    >
      <p className="ability-info-uses">{ability.uses}</p>
      {ability.skills ? (
        <dl className="ability-skills">
          {ability.skills.map(([name, description]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>
          <em>None</em> ({ability.skillNote}).
        </p>
      )}
    </InfoDialog>
  );
}

function NativeSelect({ id, label, value, options, onChange }) {
  const selected = options.find((option) => option.value === value);
  return (
    <div className="select-with-info">
      <div className="select-wrap">
        <select
          id={id}
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.name}
            </option>
          ))}
        </select>
        <Icon name="chevron" size={16} />
      </div>
      <ReferenceInfo
        name={selected?.name}
        info={selected?.info}
        referenceName={selected?.searchName ?? selected?.name}
      />
    </div>
  );
}

function ChoiceSelect({
  label,
  value,
  onChange,
  describedBy,
  options,
  showSelectedDetails = true,
  selectedInfo,
  groupBy,
  compact = false,
  placeholder = "Choose a class",
  renderName = (name) => name,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [navigationMode, setNavigationMode] = useState("keyboard");
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const selected = options.find((option) => option.id === value);
  const optionGroups = groupBy
    ? [...new Set(options.map((option) => option[groupBy]))]
    : [];

  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  useEffect(() => {
    // Hovering a clipped option must not scroll the list under the pointer.
    if (open && navigationMode === "keyboard") {
      const activeOption =
        listRef.current?.querySelectorAll('[role="option"]')[activeIndex];
      activeOption?.scrollIntoView({
        block: "nearest",
      });
    }
  }, [open, activeIndex, navigationMode]);

  // Category changes close the list before its options change.
  const optionKey = options.map((option) => option.id).join(",");
  useEffect(() => setOpen(false), [optionKey]);

  const showOptions = () => {
    setNavigationMode("keyboard");
    setActiveIndex(
      Math.max(
        0,
        options.findIndex((option) => option.id === value),
      ),
    );
    setOpen(true);
  };
  const choose = (option) => {
    if (option.disabled) return;
    onChange(option.id);
    setOpen(false);
  };

  function handleKeyDown(event) {
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      setNavigationMode("keyboard");
      if (!open) {
        showOptions();
      } else {
        setActiveIndex((index) => {
          if (event.key === "Home") return 0;
          if (event.key === "End") return options.length - 1;
          return (
            (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
            options.length
          );
        });
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) choose(options[activeIndex]);
      else showOptions();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      const index = options.findIndex((option) =>
        option.name.toLowerCase().startsWith(event.key.toLowerCase()),
      );
      if (index >= 0) {
        event.preventDefault();
        setNavigationMode("keyboard");
        setActiveIndex(index);
        setOpen(true);
      }
    }
  }

  const renderOption = (option, index) => (
    <li
      key={option.id}
      id={`${listId}-${index}`}
      role="option"
      aria-selected={option.id === value}
      aria-disabled={option.disabled || undefined}
      className={`choice-select-option ${activeIndex === index ? "active" : ""}`}
      onMouseEnter={() => {
        if (option.disabled) return;
        setNavigationMode("pointer");
        setActiveIndex(index);
      }}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => choose(option)}
    >
      {(!compact || option.icon) && <Icon name={option.icon} size={18} />}
      <span className="choice-option-copy">
        <strong>
          {renderName(option.name)}
          {option.focus && (
            <span className="choice-option-focus">{option.focus}</span>
          )}
        </strong>
        {option.benefit && <span>{option.benefit}</span>}
        <ClassChoiceDetails characterClass={option} />
      </span>
      {option.id === value && <Icon name="check" size={16} />}
    </li>
  );

  return (
    <div
      className={`choice-select${compact ? " choice-select--compact" : ""}`}
      ref={rootRef}
    >
      <button
        type="button"
        className="choice-select-trigger"
        role="combobox"
        aria-label={label}
        title={compact ? selected?.name || placeholder : undefined}
        aria-describedby={describedBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        onClick={() => (open ? setOpen(false) : showOptions())}
        onKeyDown={handleKeyDown}
      >
        {!compact && <Icon name={selected?.icon || "swords"} size={18} />}
        <span className="choice-option-copy">
          <strong>{renderName(selected?.name || placeholder)}</strong>
          {showSelectedDetails && (
            <>
              {selected?.focus && <span>· {selected.focus} ·</span>}
              <ClassChoiceDetails characterClass={selected} />
            </>
          )}
        </span>
        <Icon name="chevron" size={16} className={open ? "is-open" : ""} />
      </button>
      <ReferenceInfo
        name={value ? selected?.name : undefined}
        info={selectedInfo ?? selected?.info}
        referenceName={selected?.searchName ?? selected?.name}
      />
      {open && (
        <ul
          id={listId}
          ref={listRef}
          className="choice-select-menu"
          role="listbox"
          aria-label={label}
        >
          {groupBy
            ? optionGroups.map((group, groupIndex) => (
                <li
                  key={group}
                  role="presentation"
                  className="choice-select-group"
                >
                  <span
                    id={`${listId}-group-${groupIndex}`}
                    className="choice-select-group-label"
                  >
                    {group}
                  </span>
                  <ul
                    role="group"
                    aria-labelledby={`${listId}-group-${groupIndex}`}
                    className="choice-select-group-options"
                  >
                    {options.map((option, index) =>
                      option[groupBy] === group
                        ? renderOption(option, index)
                        : null,
                    )}
                  </ul>
                </li>
              ))
            : options.map(renderOption)}
        </ul>
      )}
    </div>
  );
}

function EquipmentControls({ character, stats, onUpdate }) {
  const { ability, characterClass, initiateAttack, weapon } = stats;
  return (
    <>
      <div className="equipment-grid">
        <div className="field-label compact-field">
          <span className="sheet-label">{ATTACK_LABEL}</span>
          <ChoiceSelect
            label={ATTACK_LABEL}
            value={character.weapon}
            onChange={(weapon) => onUpdate({ weapon })}
            options={attackOptionsFor(character).map(({ id, disabled }) => ({
              id,
              disabled,
              name: `${WEAPONS[id].name}${WEAPONS[id].twoHanded ? " (two-handed)" : ""}${disabled ? " · Learn first" : ""}`,
              searchName: WEAPONS[id].name,
            }))}
            showSelectedDetails={false}
            compact
          />
        </div>
        {hasStyle(character) && (
          <div>
            <div className="field-label compact-field">
              <span className="sheet-label">Fighting style</span>
              <ChoiceSelect
                label="Fighting style"
                value={character.style}
                onChange={(style) => onUpdate({ style })}
                options={STYLES.map((style) => ({
                  id: style.id,
                  name: style.name,
                  searchName: `${style.name} fighting style`,
                }))}
                showSelectedDetails={false}
                compact
              />
            </div>
            <p className="equipment-help">
              {STYLES.find((s) => s.id === character.style).description}.
            </p>
          </div>
        )}
      </div>
      <div className="equipment-toggles">
        {[
          "barbarian",
          "fighter",
          "paladin",
          "ranger",
          "cleric",
          "druid",
        ].includes(character.classId) && (
          <label
            className={`toggle-label ${!canShield(character) ? "disabled" : ""}`}
          >
            <input
              type="checkbox"
              checked={character.shield}
              disabled={!canShield(character)}
              onChange={(e) => onUpdate({ shield: e.target.checked })}
            />
            <span className="toggle-track" />
            <span>
              Equip a shield
              <small>
                {canShield(character)
                  ? "+2 armor class"
                  : "Requires a free hand"}
              </small>
            </span>
          </label>
        )}
        {characterClass.spells?.includes("Mage Armor") && (
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={character.mageArmor}
              onChange={(e) => onUpdate({ mageArmor: e.target.checked })}
            />
            <span className="toggle-track" />
            <span>
              Mage Armor active<small>AC becomes 13 + DEX</small>
            </span>
          </label>
        )}
      </div>
      {character.weapon === "dualblades" && (
        <p className="inline-note">
          Both attacks are combined into 2d6 + DEX. This uses your bonus action.
        </p>
      )}
      {weapon.info && (
        <p className="inline-note">
          {weapon.info}
        </p>
      )}
      {initiateAttack && (
        <p className="inline-note">
          This {initiateAttack.initiateLabel} attack uses{" "}
          {ability.toUpperCase()}.
        </p>
      )}
    </>
  );
}

function MagicControls({ character, innateSpells, onUpdate }) {
  const originFeatCantripsHeading = useId();
  const originFeatSpellsHeading = useId();
  const ancestryMagicHeading = useId();
  const initiateSlots = originFeatSlotsFor(character)
    .map((slot) => ({
      ...slot,
      lists: initiateLists(character, character[slot.feat]),
    }))
    .filter((slot) => slot.lists);
  const checkedSpellCount = character.spellChecks.filter(Boolean).length;

  return (
    <div className="magic-controls">
      {character.cantrips.length > 0 && (
        <div className="cantrip-row">
          <span className="spell-section-label">Cantrips</span>
          <div className="cantrip-options">
            {character.cantrips.map((cantrip, index) => (
              <ChoiceSelect
                key={index}
                label={`Cantrip ${index + 1}`}
                value={cantrip}
                onChange={(nextCantrip) =>
                  onUpdate({
                    cantrips: character.cantrips.map((name, slot) =>
                      slot === index ? nextCantrip : name,
                    ),
                  })
                }
                options={cantripChoicesFor(character, index).map((name) => ({
                  id: name,
                  name,
                }))}
                showSelectedDetails={false}
                compact
              />
            ))}
            {hasExtraCantripSlot(character) && (
              <ChoiceSelect
                label="Extra cantrip"
                value={character.extraCantrip}
                placeholder="Choose a cantrip"
                onChange={(extraCantrip) => onUpdate({ extraCantrip })}
                options={[
                  { id: "", name: "Choose a cantrip" },
                  ...extraCantripChoicesFor(character).map((name) => ({
                    id: name,
                    name,
                  })),
                ]}
                showSelectedDetails={false}
                compact
              />
            )}
          </div>
        </div>
      )}
      {character.spellSelections.length > 0 && (
        <div className="spell-row">
          <span className="spell-section-label">Spells</span>
          <div className="spell-grid" role="group" aria-label="Class spells">
            {character.spellSelections.map((spell, index) => (
              <div className="spell-picker" key={index}>
                <ChoiceSelect
                  label={`Spell ${index + 1}`}
                  value={spell}
                  placeholder="Choose a spell"
                  onChange={(nextSpell) =>
                    onUpdate({
                      spellSelections: character.spellSelections.map(
                        (name, slot) => (slot === index ? nextSpell : name),
                      ),
                    })
                  }
                  options={[
                    { id: "", name: "Choose a spell" },
                    ...spellChoicesFor(character, index).map((name) => ({
                      id: name,
                      name,
                    })),
                  ]}
                  renderName={(name) => <SpellName name={name} />}
                  showSelectedDetails={false}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {initiateSlots.length > 0 && (
        <section
          className="spell-row magic-source-row"
          aria-labelledby={originFeatCantripsHeading}
        >
          <span id={originFeatCantripsHeading} className="spell-section-label">
            Cantrips from the origin feat
          </span>
          <div className="cantrip-options">
            {initiateSlots.flatMap(
              ({ feat, cantrips, lists, initiateLabel, ancestry }) =>
                character[cantrips].map((value, index) => (
                  <ChoiceSelect
                    key={`${feat}-${index}`}
                    label={`${initiateLabel} cantrip ${index + 1}`}
                    value={value}
                    onChange={(name) =>
                      onUpdate({
                        [cantrips]: character[cantrips].map((pick, i) =>
                          i === index ? name : pick,
                        ),
                      })
                    }
                    options={[
                      {
                        id: "",
                        name: `${ancestry ? "Human " : ""}Initiate cantrip ${index + 1}`,
                      },
                      ...lists.cantrips
                        .filter(
                          (name) => name !== character[cantrips][1 - index],
                        )
                        .map((name) => ({ id: name, name })),
                    ]}
                    compact
                  />
                )),
            )}
          </div>
        </section>
      )}
      {initiateSlots.length > 0 && (
        <section
          className="spell-row magic-source-row"
          aria-labelledby={originFeatSpellsHeading}
        >
          <span id={originFeatSpellsHeading} className="spell-section-label">
            Spells from the origin feat
          </span>
          <div className="spell-grid">
            {initiateSlots.map(
              ({ feat, spell, lists, initiateLabel, ancestry }) => (
                <div className="spell-picker" key={feat}>
                  <ChoiceSelect
                    label={`${initiateLabel} spell`}
                    value={character[spell]}
                    onChange={(name) => onUpdate({ [spell]: name })}
                    options={[
                      {
                        id: "",
                        name: ancestry
                          ? "Human Initiate spell"
                          : "Initiate spell",
                      },
                      ...lists.spells.map((name) => ({ id: name, name })),
                    ]}
                    renderName={(name) => <SpellName name={name} />}
                    compact
                  />
                </div>
              ),
            )}
          </div>
        </section>
      )}
      {innateSpells.length > 0 && (
        <section
          className="spell-row magic-source-row ancestry-magic-row"
          aria-labelledby={ancestryMagicHeading}
        >
          <span id={ancestryMagicHeading} className="spell-section-label">
            Ancestry magic
          </span>
          <div className="cantrip-options">
            {innateSpells.map(({ name, kind }) => (
              <div className="spell-reference" key={`${kind}-${name}`}>
                <span className="sheet-label">{kind} · </span>
                <SpellName name={name} />
                <ReferenceInfo name={name} />
              </div>
            ))}
          </div>
        </section>
      )}
      {character.spellChecks.length > 0 && (
        <div className="spell-count-row" role="group" aria-label="Spells used">
          <span className="spell-section-label">Spells used</span>
          {character.spellChecks.map((checked, index) => (
            <input
              key={index}
              className="spell-counter-checkbox"
              type="checkbox"
              aria-label={`Spell counter box ${index + 1}`}
              checked={checked}
              onChange={(event) =>
                onUpdate({
                  spellChecks: character.spellChecks.map((value, slot) =>
                    slot === index ? event.target.checked : value,
                  ),
                })
              }
            />
          ))}
          <span
            className="spell-counter-total"
            aria-live="polite"
            aria-atomic="true"
          >
            {checkedSpellCount} / {character.spellChecks.length}
          </span>
        </div>
      )}
    </div>
  );
}

function SheetSections({ character, stats, onUpdate }) {
  const sections = summariseSheet(character, stats);
  const featSlots = originFeatSlotsFor(character);
  const { ancestry, ancestryMagic } = stats;
  const innateSpells = [
    ...ancestryMagic.cantrips.map((name) => ({ name, kind: "Cantrip" })),
    ...ancestryMagic.spells.map((name) => ({ name, kind: "Spell" })),
  ];
  const showElfCantrip = Boolean(onUpdate && character.ancestry === "elf");
  const showMagicControls = Boolean(
    onUpdate &&
    (stats.characterClass.spells ||
      innateSpells.length > 0 ||
      featSlots.some(({ cantrips }) => character[cantrips].length)),
  );

  if (onUpdate) {
    const traits = sections.find((section) => section.id === "traits");
    if (traits) {
      traits.items = traits.items.filter(
        (item) => !featSlots.some(({ feat }) => item.id === feat),
      );
    } else {
      sections.unshift({ id: "traits", title: "TRAITS & FEATURES", items: [] });
    }
  }

  if (
    (showElfCantrip || showMagicControls) &&
    !sections.some((section) => section.id === "magic")
  ) {
    sections.push({ id: "magic", title: "MAGIC & SPELLS", items: [] });
  }

  const renderItems = (section, sourceType, { lineageOnly = false } = {}) => {
    if (onUpdate && section.id === "magic") return null;
    const items = section.items.filter(
      (item) =>
        (!sourceType || item.sourceType === sourceType) &&
        (!onUpdate || (item.id === "ancestry-lineage") === lineageOnly) &&
        (!onUpdate || section.id === "traits" || item.id === "armor"),
    );
    if (!items.length) return null;
    return (
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.source && (
              <span className="sheet-label">{item.source} · </span>
            )}
            <SpellName name={item.text} />
            {item.detail && (!onUpdate || item.id !== "metamagic") && (
              <span className="sheet-item-detail"> · {item.detail}</span>
            )}
            {item.info && (
              <>
                <InfoDialog title={item.text}>
                  <p>{item.info}</p>
                </InfoDialog>
                <span className="sheet-item-detail feature-info-print">
                  {" · "}
                  {item.info}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    );
  };

  const renderFeatSlot = ({ feat, label, ancestry, castingAbility, initiateLabel }) => (
    <div className="feature-choice-controls" key={feat}>
      <div className="field-label compact-field">
        <span>
          {ancestry && <span className="sheet-label">{stats.ancestry.name} · </span>}
          {ancestry ? "Origin feat" : label}
        </span>
        <ChoiceSelect
          label={label}
          value={character[feat]}
          selectedInfo={ORIGIN_FEAT_INFO[character[feat]]}
          onChange={(name) => onUpdate({ [feat]: name })}
          options={[
            {
              id: "",
              name: ancestry ? "Choose a feat" : "5e no origin feat",
            },
            ...ORIGIN_FEATS.map((name) => ({ id: name, name })),
          ]}
          showSelectedDetails={false}
          compact
        />
      </div>
      {character[castingAbility] && (
        <div className="field-label compact-field">
          <span>
            <span className="sheet-label">{character[feat]} · </span>
            Cast with
          </span>
          <ChoiceSelect
            label={`${initiateLabel} casting ability`}
            value={character[castingAbility]}
            onChange={(ability) =>
              onUpdate({ [castingAbility]: ability })
            }
            options={INITIATE_ABILITY_OPTIONS}
            showSelectedDetails={false}
            compact
          />
        </div>
      )}
    </div>
  );

  return sections.map((section) => (
    <div
      className={`sheet-section sheet-section--${section.id}`}
      key={section.id}
    >
      <h3>{section.title}</h3>
      {onUpdate && section.id === "equipment" && (
        <EquipmentControls
          character={character}
          stats={stats}
          onUpdate={onUpdate}
        />
      )}
      {renderItems(
        section,
        onUpdate && section.id === "traits" ? "ancestry" : undefined,
      )}
      {onUpdate && section.id === "traits" && ancestry.lineages && (
        <div className="feature-choice-controls">
          <div className="field-label compact-field">
            <span>
              <span className="sheet-label">{ancestry.name} · </span>
              {ancestry.lineageLabel}
            </span>
            <ChoiceSelect
              label={ancestry.lineageLabel}
              value={character.ancestryLineage}
              onChange={(ancestryLineage) => onUpdate({ ancestryLineage })}
              options={[
                { id: "", name: "Choose a lineage" },
                ...ancestry.lineages,
              ]}
              showSelectedDetails={false}
              compact
            />
          </div>
          {character.ancestryCastingAbility && (
            <div className="field-label compact-field">
              <span>
                <span className="sheet-label">{ancestry.name} · </span>
                Cast with
              </span>
              <ChoiceSelect
                label="Ancestry casting ability"
                value={character.ancestryCastingAbility}
                onChange={(ancestryCastingAbility) => onUpdate({ ancestryCastingAbility })}
                options={INITIATE_ABILITY_OPTIONS.map(({ id, name }) => ({
                  id,
                  name,
                  searchName: `${ancestry.name} ${name} spellcasting ability`,
                }))}
                showSelectedDetails={false}
                compact
              />
            </div>
          )}
        </div>
      )}
      {onUpdate && section.id === "traits" && ancestry.lineages &&
        renderItems(section, "ancestry", { lineageOnly: true })}
      {onUpdate &&
        character.ancestry === "other" &&
        section.id === "traits" && (
          <label className="field-label conditional-field">
            <span>
              <span className="sheet-label">{ancestry.name} · </span>
              Your ancestry
            </span>
            <input
              value={character.otherAncestry}
              maxLength={120}
              placeholder="A name for your roots"
              onChange={(e) => onUpdate({ otherAncestry: e.target.value })}
            />
          </label>
        )}
      {onUpdate &&
        section.id === "traits" &&
        featSlots.filter(({ ancestry }) => ancestry).map(renderFeatSlot)}
      {onUpdate && section.id === "traits" && renderItems(section, "class")}
      {onUpdate &&
        section.id === "traits" &&
        hasMetamagic(character) &&
        character.metamagic.map((value, index) => (
          <div className="field-label compact-field" key={index}>
            <span>
              <span className="sheet-label">{stats.characterClass.name} · </span>
              Metamagic {index + 1}
            </span>
            <ChoiceSelect
              label={`Metamagic ${index + 1}`}
              value={value}
              selectedInfo={METAMAGIC_INFO[value]}
              onChange={(name) =>
                onUpdate({
                  metamagic: character.metamagic.map((pick, slot) =>
                    slot === index ? name : pick,
                  ),
                })
              }
              options={[
                { id: "", name: "Choose Metamagic" },
                ...METAMAGIC_OPTIONS.filter((name) => name !== character.metamagic[1 - index])
                  .map((name) => ({ id: name, name })),
              ]}
              showSelectedDetails={false}
              compact
            />
          </div>
        ))}
      {onUpdate &&
        section.id === "traits" &&
        featSlots.filter(({ ancestry }) => !ancestry).map(renderFeatSlot)}
      {showElfCantrip && section.id === "magic" && (
        <div className="field-label conditional-field compact-field">
          <span>Extra elf cantrip</span>
          <ChoiceSelect
            label="Extra elf cantrip"
            value={character.elfCantrip}
            placeholder={character.elfCantrip.trim() || "Choose a cantrip"}
            onChange={(elfCantrip) => onUpdate({ elfCantrip })}
            options={elfCantripsFor(character).map((name) => ({
              id: name,
              name,
            }))}
            showSelectedDetails={false}
            compact
          />
        </div>
      )}
      {showMagicControls && section.id === "magic" && (
        <MagicControls
          character={character}
          innateSpells={innateSpells}
          onUpdate={onUpdate}
        />
      )}
    </div>
  ));
}

function HitPointCounter({ current, maximum, onChange }) {
  return (
    <div className="hp-counter">
      <button
        type="button"
        className="hp-adjust"
        aria-label="Decrease hit points"
        disabled={current <= 0}
        onClick={() => onChange(current - 1)}
      >
        <Icon name="chevronLeft" size={16} />
      </button>
      <strong>
        <output aria-label="Current and maximum hit points">
          {current}/{maximum}
        </output>
      </strong>
      <button
        type="button"
        className="hp-adjust"
        aria-label="Increase hit points"
        onClick={() => onChange(current + 1)}
      >
        <Icon name="chevronRight" size={16} />
      </button>
    </div>
  );
}

function Summary({ character, stats, onExport, onUpdate }) {
  const c = character;
  const { characterClass, ancestry } = stats;
  const ancestryName =
    c.ancestry === "other"
      ? c.otherAncestry || "Other ancestry"
      : ancestry.name;
  return (
    <aside className="summary-column" aria-label="Live character sheet">
      <div className="character-sheet">
        <div className="sheet-topline">
          <span>YOUR CHARACTER SHEET</span>
          <Icon name="dice" size={22} />
        </div>
        <div className="sheet-identity">
          <span className="sheet-emblem">
            <Icon name={characterClass.icon} size={34} />
          </span>
          <span className="sheet-level">LEVEL {c.level}</span>
          <h2>{c.name.trim() || "Your next legend"}</h2>
          <p>
            {ancestryName} <span>·</span> {characterClass.name}
          </p>
        </div>
        <div className="sheet-stats" aria-live="polite" aria-atomic="true">
          <div>
            <span className="stat-label">
              <Icon name="heart" size={15} />
              Hit points
            </span>
            <HitPointCounter
              current={stats.currentHp}
              maximum={stats.hp}
              onChange={(currentHp) => onUpdate({ currentHp })}
            />
          </div>
          <div>
            <span className="stat-label">
              <Icon name="shield" size={15} />
              Armor class
            </span>
            <strong>
              {stats.ac ?? "—"}
              <small>AC</small>
            </strong>
          </div>
          <div>
            <span className="stat-label">
              <Icon name="swords" size={15} />
              Attack
            </span>
            <strong className="damage-stat">
              {stats.save || `1d20 + ${stats.attack}`}
            </strong>
          </div>
          <div>
            <span className="stat-label">
              <Icon name="sparkles" size={15} />
              Damage
            </span>
            <strong className="damage-stat">{stats.damage}</strong>
          </div>
        </div>
        <div className="sheet-abilities">
          {ABILITIES.map((a) => (
            <div key={a.id}>
              <span>{a.short}</span>
              <strong>{signed(c.abilities[a.id])}</strong>
            </div>
          ))}
        </div>
        <SheetSections character={c} stats={stats} />
        {c.notes.trim() && (
          <div className="sheet-section print-notes">
            <h3>ADVENTURE NOTES</h3>
            <p>{c.notes}</p>
          </div>
        )}
        <button className="primary-button" onClick={() => window.print()}>
          <Icon name="print" size={17} />
          Print character sheet
        </button>
        <button className="export-button" onClick={onExport}>
          <Icon name="download" size={16} />
          Export character
        </button>
        <p className="sheet-footnote">
          {stats.rules.name} · Rules from your table
          {c.level === 2 ? " · Level 2 HP uses average hit-die gain." : ""}
        </p>
      </div>
      <div className="table-tip">
        <Icon name="dice" size={25} />
        <div>
          <h3>A roll should mean something.</h3>
          <p>
            Roll when there’s pressure, training is needed, or failure has a
            real consequence.
          </p>
        </div>
      </div>
    </aside>
  );
}

function App() {
  const [character, setCharacter] = useState(() => {
    try {
      return normaliseCharacter(
        JSON.parse(localStorage.getItem(STORAGE_KEY)) || DEFAULT_CHARACTER,
      );
    } catch {
      return normaliseCharacter(DEFAULT_CHARACTER);
    }
  });
  const [classGroup, setClassGroup] = useState(
    () =>
      CLASSES.find((characterClass) => characterClass.id === character.classId)
        .group,
  );
  const [saveStatus, setSaveStatus] = useState("Saved on this device");
  const [notice, setNotice] = useState("");
  const stats = calculate(character);
  const { characterClass: currentClass, rules } = stats;
  const update = (patch) =>
    setCharacter((previous) => updateCharacter(previous, patch));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(character));
      setSaveStatus("Saved on this device");
    } catch {
      setSaveStatus("Browser saving unavailable");
    }
  }, [character]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  function changeClass(classId) {
    const nextClass = CLASSES.find((c) => c.id === classId);
    setClassGroup(nextClass.group);
    update({
      classId,
      spells: [],
      spellSelections: [],
      spellChecks: [],
      weapon: DEFAULT_CHARACTER.weapon,
      shield: false,
      cantrips: defaultCantripsFor(nextClass),
      cantrip: nextClass.cantrips?.[0] || "",
      extraCantrip: "",
    });
  }

  function exportCharacter() {
    const file = new Blob(
      [
        JSON.stringify(
          {
            ...character,
            summary: {
              hp: stats.hp,
              currentHp: stats.currentHp,
              ac: stats.ac,
              attack: stats.save || `d20 ${signed(stats.attack)}`,
              damage: stats.damage,
            },
            rules:
              "Simplified user-provided table; levels 1–2. Level 2 HP uses average hit-die gain. Druid AC uses 12 + DEX, plus 2 with a shield.",
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${
      (character.name.trim() || "my-character")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "my-character"
    }.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Character exported.");
  }

  function resetCharacter() {
    if (
      window.confirm(
        "Start a new character? This replaces the character saved on this device.",
      )
    ) {
      setCharacter(normaliseCharacter(DEFAULT_CHARACTER));
      setClassGroup(
        CLASSES.find(
          (characterClass) => characterClass.id === DEFAULT_CHARACTER.classId,
        ).group,
      );
      setNotice("A fresh page for a new adventure.");
    }
  }

  return (
    <RulesEditionContext value={rules.referenceEdition}>
      {/* <header className="site-header"><div className="header-inner"><a className="brand" href="#top" aria-label="Character Forge home"><span className="brand-mark"><Icon name="dice" size={27}/></span><span>Character<span className="brand-light"> Forge</span></span></a><span className="header-divider"/><span className="header-caption">A little preparation. A great adventure.</span><span className="edition-badge">D&D 5.5<span className="badge-detail"> <span>·</span> CHARACTER BUILDER</span></span></div></header> */}
      <main className="page-shell" id="top">
        <div className="page-intro">
          <div>
            {/* <div className="eyebrow">
            <span />THE NEXT CHAPTER IS YOURS
          </div> */}
            {/* <h1>Make your next <em>legend.</em></h1> */}
            {/* <p>
              Choose your strengths. Find your calling. Bring a character to
              life.
            </p> */}
          </div>
          <div className="page-intro-controls">
            <div className="edition-switch">
              <label htmlFor="rules-edition">Rules</label>
              <NativeSelect
                id="rules-edition"
                label="Rules edition"
                value={character.edition}
                onChange={(edition) => update({ edition })}
                options={RULES_OPTIONS}
              />
            </div>
            <div className="save-status">
              <Icon name="check" size={15} />
              {saveStatus}
            </div>
          </div>
        </div>
        <div className="builder-layout">
          <div className="builder-column">
            {/* <Section icon="book" title="The basics" description="Every good story starts with a name."> */}
            {/* <Section icon="book" title="Every good story starts with a name"> */}

            <Section>
              <div className="identity-fields">
                <label className="field-label name-field">
                  <span className="sr-only">Character name</span>
                  <input
                    value={character.name}
                    placeholder="What will they call you?"
                    maxLength={120}
                    autoComplete="off"
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
                <NativeSelect
                  label="Level"
                  value={character.level}
                  onChange={(level) => update({ level: Number(level) })}
                  options={[
                    { value: 1, name: "Level 1" },
                    { value: 2, name: "Level 2" },
                  ]}
                />
              </div>
              <br />
              <div className="identity-choices">
                <div>
                  <ChoiceSelect
                    label="Ancestry"
                    value={character.ancestry}
                    onChange={(ancestry) => update({ ancestry })}
                    options={ANCESTRIES}
                  />
                </div>
                <div>
                  <ChoiceSelect
                    label="Class"
                    value={character.classId}
                    onChange={changeClass}
                    options={CLASSES}
                    groupBy="group"
                    showSelectedDetails={false}
                  />
                </div>
              </div>
              <Section
                // icon="sparkles"
                // title="Assign ability bonuses and penalties totalling +6. Maximum +3 each"
                description="Assign ability bonuses and penalties totalling +6. +3 max (e.g. +0 +3 +3 +0 +1 −1)."
                aside={
                  <span
                    className={`points-badge ${stats.total === 6 ? "valid" : "invalid"}`}
                    aria-live="polite"
                  >
                    <Icon
                      name={
                        stats.total === 6
                          ? "check"
                          : stats.total < 6
                            ? "triangleUp"
                            : "triangleDown"
                      }
                      size={14}
                    />{" "}
                    {signed(stats.total)} <span>/ +6</span>
                  </span>
                }
              >
                <div className="ability-grid">
                  {ABILITIES.map((ability) => (
                    <div
                      className="ability-card"
                      key={ability.id}
                      title={`${ability.name}: ${ability.description}`}
                    >
                      <button
                        className="ability-adjust ability-increase"
                        aria-label={`Increase ${ability.name}`}
                        disabled={character.abilities[ability.id] >= 3}
                        onClick={() =>
                          update({
                            abilities: {
                              ...character.abilities,
                              [ability.id]: character.abilities[ability.id] + 1,
                            },
                          })
                        }
                      >
                        <Icon name="triangleUp" size={14} />
                      </button>
                      <div className="ability-readout">
                        <div className="ability-label">
                          <AbilityInfo ability={ability} />
                          <span>{ability.short}</span>
                        </div>
                        <div className="ability-value">
                          {signed(character.abilities[ability.id])}
                        </div>
                      </div>
                      <button
                        className="ability-adjust ability-decrease"
                        aria-label={`Decrease ${ability.name}`}
                        disabled={character.abilities[ability.id] <= -9}
                        onClick={() =>
                          update({
                            abilities: {
                              ...character.abilities,
                              [ability.id]: character.abilities[ability.id] - 1,
                            },
                          })
                        }
                      >
                        <Icon name="triangleDown" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                {/* <div className="ability-footer">
                <span
                  className={stats.total !== 6 ? "points-warning" : ""}
                  aria-live="polite"
                >
                  {stats.total === 6
                    ? "All points assigned. Looking good."
                    : stats.total < 6
                      ? `${6 - stats.total} more ${6 - stats.total === 1 ? "point" : "points"} to assign.`
                      : `Remove ${stats.total - 6} ${stats.total - 6 === 1 ? "point" : "points"} to reach +6.`}
                </span>
                <button
                  className="text-button"
                  onClick={() =>
                    update({
                      abilities: {
                        str: 3,
                        dex: 3,
                        con: 2,
                        int: -1,
                        wis: -1,
                        cha: 0,
                      },
                    })
                  }
                >
                  Use the sheet’s example
                </button>
              </div> */}
              </Section>

              <div
                className="sheet-stats sheet-stats--no-bottom-border"
                aria-live="polite"
                aria-atomic="true"
              >
                <div>
                  <span className="stat-label">
                    <Icon name="heart" size={15} />
                    Hit points
                  </span>
                  <HitPointCounter
                    current={stats.currentHp}
                    maximum={stats.hp}
                    onChange={(currentHp) => update({ currentHp })}
                  />
                </div>
                <div>
                  <span className="stat-label">
                    <Icon name="shield" size={15} />
                    Armor class
                  </span>
                  <strong>
                    {stats.ac ?? "—"}
                    <small>AC</small>
                  </strong>
                </div>
                <div>
                  <span className="stat-label">
                    <Icon name="swords" size={15} />
                    Attack
                  </span>
                  <strong className="damage-stat">
                    {stats.save || `1d20 + ${stats.attack}`}
                  </strong>
                </div>
                <div>
                  <span className="stat-label">
                    <Icon name="sparkles" size={15} />
                    Damage
                  </span>
                  <strong className="damage-stat">{stats.damage}</strong>
                </div>
              </div>
            </Section>

            {/* <Section
            // icon="leaf"
            // title="Choose an ancestry"
            // description="Choose an ancestry and the traits that come with it."
            >
            </Section> */}

            <div className="builder-sheet-sections">
              <SheetSections
                character={character}
                stats={stats}
                onUpdate={update}
              />
              <div className="sheet-section sheet-section--notes">
                <h3>
                  <label htmlFor="character-notes">Notes</label>
                </h3>
                <textarea
                  id="character-notes"
                  rows={4}
                  maxLength={NOTES_MAX_LENGTH}
                  value={character.notes}
                  onChange={(event) => update({ notes: event.target.value })}
                />
              </div>
            </div>
            <div className="builder-bottom">
              <button className="reset-button" onClick={resetCharacter}>
                <Icon name="reset" size={15} />
                Start fresh
              </button>
              <span>Built for the story you want to tell.</span>
            </div>

            <div>
              <button className="primary-button" onClick={() => window.print()}>
                <Icon name="print" size={17} />
                Print character sheet
              </button>
              <button className="export-button" onClick={exportCharacter}>
                <Icon name="download" size={16} />
                Export character
              </button>
              <p className="sheet-footnote">
                {rules.name} · Rules from your table
                {character.level === 2
                  ? " · Level 2 HP uses average hit-die gain."
                  : ""}
              </p>
            </div>
            <details className="rules-details">
              <summary>
                <span>
                  <Icon name="book" size={18} />A note on these rules
                </span>
                <Icon name="chevron" size={16} />
              </summary>
              <div>
                <p>
                  This builder follows your simplified table, including its
                  selected weapons and fixed +2 attack proficiency. It covers
                  levels 1 and 2.
                </p>
                <p>
                  Ability values are bonuses, not raw scores. They must total
                  +6, with a maximum of +3 each. The lowest mathematically
                  possible value in a valid spread is −9. Hit points have a
                  minimum of one per level.
                </p>
                <p>
                  <strong>Level 2 HP:</strong> the table mostly gives starting
                  HP. This builder adds the average hit-die gain (half the
                  class’s starting die + 1) and CON at level 2, plus the dwarf
                  bonus. Confirm this assumption with your DM.
                </p>
                <p>
                  <strong>Equipment:</strong> two-handed weapons disable
                  shields. Medium armor uses 13 + DEX (maximum +2). Fighter
                  fighting-style bonuses apply to matching attacks.
                </p>
                <p>
                  <strong>Spell choices:</strong> the table’s warlock list says
                  “2 of 2” but names four spells; choose two of the four here.
                  Paladin and ranger spell names are not supplied. An elf’s
                  extra cantrip uses the small wizard list.
                </p>
                {currentClass.legacy && (
                  <p>
                    <strong>{currentClass.name} source notes:</strong>{" "}
                    {currentClass.legacy}
                  </p>
                )}
                <p>
                  <strong>At the table:</strong> check abilities against DC and
                  attacks against AC. Roll 1d20 + the relevant ability only when
                  there is time pressure, a need for specific training, or a
                  real consequence for failure. With enough time and resources,
                  assume success.
                </p>
              </div>
            </details>

            <div className="table-tip">
              <Icon name="dice" size={25} />
              <div>
                <h3>A roll should mean something.</h3>
                <p>
                  Roll when there’s pressure, training is needed, or failure has
                  a real consequence.
                </p>
              </div>
            </div>

            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />
            <br />

            {/* ------------------------------------- */}

            {currentClass.spells && (
              <p className="field-help spell-swap-help">
                Choose a different spell to swap it.
              </p>
            )}

            <Section
              // icon="swords"
              // title="Find your calling"
              description="Pick a class. Your sheet will take care of the numbers."
            >
              <div
                className="class-tabs"
                role="group"
                aria-label="Class category"
              >
                {["Martials", "Casters"].map((group) => (
                  <button
                    key={group}
                    type="button"
                    className={classGroup === group ? "active" : ""}
                    aria-pressed={classGroup === group}
                    onClick={() => setClassGroup(group)}
                  >
                    <Icon
                      name={group === "Martials" ? "swords" : "sparkles"}
                      size={17}
                    />
                    {group}
                    <span>
                      {
                        CLASSES.filter(
                          (characterClass) => characterClass.group === group,
                        ).length
                      }
                    </span>
                  </button>
                ))}
              </div>
              <ChoiceSelect
                label={`${classGroup} class`}
                value={character.classId}
                onChange={changeClass}
                describedBy="class-detail"
                options={CLASSES.filter(
                  (characterClass) => characterClass.group === classGroup,
                )}
              />
              <p id="class-detail" className="choice-selection-detail">
                {/* <strong>{currentClass.focus}</strong> ·{" "} */}
                {currentClass.description}
              </p>

              {currentClass.features.length > 0 && (
                <details className="feature-details" open>
                  <summary>
                    Class features & level progression
                    <Icon name="chevron" size={16} />
                  </summary>
                  <ul>
                    {currentClass.features.map((feature, i) => (
                      <li
                        key={i}
                        className={
                          feature.level > character.level ? "upcoming" : ""
                        }
                      >
                        <span>LV {feature.level}</span>
                        <p>
                          {feature.text}
                          {feature.level > character.level && (
                            <em>Unlocks next level</em>
                          )}
                        </p>
                        {feature.info && (
                          <InfoDialog title={feature.text}>
                            <p>{feature.info}</p>
                          </InfoDialog>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </Section>

            {/* <Section
              icon="shield"
              title="Tools of the trade"
              description="Choose how you fight and what keeps you standing."
            >
              <div className="equipment-grid">
                <label className="field-label">
                  Weapon or attack
                  <div className="select-wrap">
                    <select
                      value={character.weapon}
                      onChange={(e) => update({ weapon: e.target.value })}
                    >
                      {weaponsFor(character).map((key) => (
                        <option value={key} key={key}>
                          {WEAPONS[key].name}
                          {WEAPONS[key].twoHanded ? " (two-handed)" : ""}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevron" size={16} />
                  </div>
                </label>
                {hasStyle(character) && (
                  <label className="field-label">
                    Fighting style
                    <div className="select-wrap">
                      <select
                        value={character.style}
                        onChange={(e) => update({ style: e.target.value })}
                      >
                        {STYLES.map((style) => (
                          <option key={style.id} value={style.id}>
                            {style.name}
                          </option>
                        ))}
                      </select>
                      <Icon name="chevron" size={16} />
                    </div>
                  </label>
                )}
              </div>
              <div className="equipment-toggles">
                {[
                  "barbarian",
                  "fighter",
                  "paladin",
                  "ranger",
                  "cleric",
                  "druid",
                ].includes(character.classId) && (
                  <label
                    className={`toggle-label ${!canShield(character) ? "disabled" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={character.shield}
                      disabled={!canShield(character)}
                      onChange={(e) => update({ shield: e.target.checked })}
                    />
                    <span className="toggle-track" />
                    <span>
                      Equip a shield
                      <small>
                        {canShield(character)
                          ? "+2 armor class"
                          : "Requires a free hand"}
                      </small>
                    </span>
                  </label>
                )}
                {character.classId === "wizard" && (
                  <label className="toggle-label">
                    <input
                      type="checkbox"
                      checked={character.mageArmor}
                      onChange={(e) => update({ mageArmor: e.target.checked })}
                    />
                    <span className="toggle-track" />
                    <span>
                      Mage Armor active<small>AC becomes 13 + DEX</small>
                    </span>
                  </label>
                )}
              </div>
              {hasStyle(character) && (
                <p className="equipment-help">
                  {STYLES.find((s) => s.id === character.style).description}.
                </p>
              )}
              {character.weapon === "dualblades" && (
                <p className="inline-note">
                  <Icon name="info" size={16} />
                  Both attacks are combined into 2d6 + DEX. This uses your bonus
                  action.
                </p>
              )}
              {["firebolt", "eldritchblast", "truestrike"].includes(
                character.weapon,
              ) && (
                <p className="inline-note">
                  <Icon name="info" size={16} />
                  This is your selected damage option. Add it to your cantrips
                  with your DM; the table doesn’t define a complete cantrip
                  allowance.
                </p>
              )}
            </Section> */}

            {/* {currentClass.spells && (
              <Section
                icon="book"
                title="A touch of magic"
                description={`Choose ${currentClass.spellCount} spells from your class list.`}
                aside={
                  <span
                    className={`points-badge ${character.spells.length === currentClass.spellCount ? "valid" : ""}`}
                  >
                    {character.spells.length}{" "}
                    <span>/ {currentClass.spellCount}</span>
                  </span>
                }
              >
                <div className="cantrip-row">
                  <span>CANTRIPS</span>
                  {currentClass.chooseCantrip ? (
                    <div className="cantrip-options">
                      {currentClass.cantrips.map((cantrip) => (
                        <label key={cantrip}>
                          <input
                            type="radio"
                            name="cantrip"
                            checked={character.cantrip === cantrip}
                            onChange={() => update({ cantrip })}
                          />
                          {cantrip}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p>{currentClass.cantrips.join(" · ")}</p>
                  )}
                </div>
                <div
                  className="spell-grid"
                  role="group"
                  aria-label="Class spells"
                >
                  {currentClass.spells.map((spell) => {
                    const checked = character.spells.includes(spell);
                    return (
                      <label
                        key={spell}
                        className={`spell-choice ${checked ? "checked" : ""} ${!checked && character.spells.length >= currentClass.spellCount ? "at-limit" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={
                            !checked &&
                            character.spells.length >= currentClass.spellCount
                          }
                          onChange={() => toggleSpell(spell)}
                        />
                        <span className="checkbox-mark">
                          {checked && <Icon name="check" size={13} />}
                        </span>
                        {spell}
                      </label>
                    );
                  })}
                </div>
                <p className="field-help">
                  Uncheck a spell to swap it for another.
                </p>
              </Section>
            )} */}
          </div>
          <Summary
            character={character}
            stats={stats}
            onExport={exportCharacter}
            onUpdate={update}
          />
        </div>
        <footer className="site-footer">
          <span className="footer-brand">
            <Icon name="dice" size={18} />
            Character Forge
          </span>
          <span>Your character. Your choices. Your adventure.</span>
        </footer>
      </main>
      {notice && (
        <div role="status" className="toast">
          <Icon name="check" size={16} />
          {notice}
        </div>
      )}
    </RulesEditionContext>
  );
}

createRoot(document.getElementById("root")).render(<App />);
