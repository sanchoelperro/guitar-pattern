// Section tabs plus controls for the selected section (name, repeats,
// move, duplicate, delete). Stateless: everything comes in as props and
// goes out through callbacks; Composer owns the state.

import { displayName, MAX_REPEATS, MAX_SECTION_NAME_LENGTH, MAX_SECTIONS, MIN_REPEATS } from "@/lib/sections";
import type { Section } from "@/types";

type SectionBarProps = {
  sections: Section[];
  selectedId: string;
  /** Index of the section currently playing, or null when stopped. */
  playingIndex: number | null;
  onSelect: (sectionId: string) => void;
  onAdd: () => void;
  onRename: (sectionId: string, name: string) => void;
  onRepeatsChange: (sectionId: string, repeats: number) => void;
  onMove: (sectionId: string, offset: -1 | 1) => void;
  onDuplicate: (sectionId: string) => void;
  onDelete: (sectionId: string) => void;
};

export default function SectionBar(props: SectionBarProps) {
  const { sections, selectedId, playingIndex, onSelect, onAdd } = props;
  const selectedIndex = sections.findIndex((s) => s.id === selectedId);
  const selected = sections[selectedIndex];
  const isFull = sections.length >= MAX_SECTIONS;

  return (
    <div className="flex flex-col gap-3">
      {/* Tabs */}
      <div role="tablist" aria-label="Sections" className="flex flex-wrap items-center gap-2">
        {sections.map((section, index) => {
          const isSelected = section.id === selectedId;
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelect(section.id)}
              className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium ${
                isSelected
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-stone-300 bg-white text-stone-800 hover:border-teal-600"
              }`}
            >
              {index === playingIndex && <span aria-label="playing">▶</span>}
              {displayName(section)}
              {section.repeats > 1 && <span className="opacity-75">×{section.repeats}</span>}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onAdd}
          disabled={isFull}
          className="rounded-md border border-dashed border-stone-400 px-3 py-1.5 text-sm text-stone-600 hover:border-teal-600 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          + Section
        </button>
      </div>

      {/* Controls for the selected section */}
      {selected && (
        <SelectedSectionControls
          {...props}
          section={selected}
          isFirst={selectedIndex === 0}
          isLast={selectedIndex === sections.length - 1}
          canDuplicate={!isFull}
          canDelete={sections.length > 1}
        />
      )}
    </div>
  );
}

type ControlsProps = SectionBarProps & {
  section: Section;
  isFirst: boolean;
  isLast: boolean;
  canDuplicate: boolean;
  canDelete: boolean;
};

function SelectedSectionControls(props: ControlsProps) {
  const { section, isFirst, isLast, canDuplicate, canDelete } = props;
  const { onRename, onRepeatsChange, onMove, onDuplicate, onDelete } = props;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-stone-200 bg-white p-3 text-sm">
      <label className="flex items-center gap-2 text-stone-700">
        Name
        <input
          value={section.name}
          onChange={(e) => onRename(section.id, e.target.value)}
          maxLength={MAX_SECTION_NAME_LENGTH}
          placeholder="Untitled section"
          className="w-40 rounded-md border border-stone-300 px-2 py-1 text-base text-stone-900 focus:border-teal-600 focus:outline-none"
        />
      </label>

      <div className="flex items-center gap-2 text-stone-700">
        <span>Repeats</span>
        <SmallButton
          label="Fewer repeats"
          onClick={() => onRepeatsChange(section.id, section.repeats - 1)}
          disabled={section.repeats <= MIN_REPEATS}
        >
          −
        </SmallButton>
        <span className="w-6 text-center font-mono font-semibold">{section.repeats}</span>
        <SmallButton
          label="More repeats"
          onClick={() => onRepeatsChange(section.id, section.repeats + 1)}
          disabled={section.repeats >= MAX_REPEATS}
        >
          +
        </SmallButton>
      </div>

      <div className="flex items-center gap-2">
        <SmallButton label="Move section left" onClick={() => onMove(section.id, -1)} disabled={isFirst}>
          ←
        </SmallButton>
        <SmallButton label="Move section right" onClick={() => onMove(section.id, 1)} disabled={isLast}>
          →
        </SmallButton>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onDuplicate(section.id)}
          disabled={!canDuplicate}
          className="text-stone-600 underline hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => onDelete(section.id)}
          disabled={!canDelete}
          className="text-red-700 underline hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

type SmallButtonProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: string;
};

function SmallButton({ label, onClick, disabled = false, children }: SmallButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="h-7 w-7 rounded-md border border-stone-300 bg-white text-stone-700 hover:border-teal-600 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
