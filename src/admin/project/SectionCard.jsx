import React from 'react';
import { FaChevronDown, FaEyeSlash, FaImage, FaArrowDown, FaArrowUp, FaTrashAlt } from 'react-icons/fa';
import { LuCopy, LuGripVertical } from 'react-icons/lu';
import { SECTION_TITLE_MAX, isEmptySection } from '../../lib/sections';
import { Icon, Switch } from '../ui';
import RichTextEditor from './RichTextEditor';
import SectionImages from './SectionImages';

const round =
  'inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-admin-border text-admin-body hover:border-admin-accent-border hover:text-admin-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-admin-border disabled:hover:text-admin-body';
const label = 'flex items-center gap-1 text-sm font-bold text-admin-label';
const subLabel = 'text-xs font-normal text-admin-muted';
const fieldInput =
  'h-9 w-full rounded-[5px] border border-admin-border bg-admin-input px-3 text-sm text-admin-strong placeholder-admin-placeholder focus:border-admin-accent-border focus:outline-none focus:ring-1 focus:ring-admin-accent';

export default function SectionCard({ section, index, count, sections, controls, drag }) {
  const first = index === 0;
  const empty = isEmptySection(section);
  const open = controls.openId === section.id;
  const bodyId = `section-body-${section.id}`;
  const uid = `section-${section.id}`;
  const movable = !first && !empty;
  const atEnd = index >= count - 2; // the last real section: the placeholder follows it

  return (
    <li
      onDragOver={drag.over(section.id)}
      onDrop={drag.drop(section.id)}
      className={`group/card rounded-[7px] border bg-admin-card transition-colors duration-150 ${
        drag.overId === section.id ? 'border-admin-accent' : 'border-admin-subtle hover:border-admin-accent-border'
      } ${
        drag.dragId === section.id ? 'opacity-40' : ''
      } ${!section.visible ? 'opacity-75' : ''}`}
    >
      <div className={`flex h-[51px] items-center gap-2 rounded-t-[7px] pl-4 pr-3 transition-colors duration-150 group-hover/card:bg-white/[0.03] ${open ? 'border-b border-admin-border' : 'rounded-b-[7px]'}`}>
        <span
          draggable={movable}
          onDragStart={drag.start(section.id)}
          onDragEnd={drag.end}
          title={movable ? 'Drag to reorder' : undefined}
          aria-hidden="true"
          className={`flex rounded p-1 text-admin-muted transition-colors duration-150 ${movable ? 'cursor-grab group-hover/card:text-admin-accent hover:bg-white/[0.06] hover:text-admin-accent active:cursor-grabbing' : 'invisible'}`}
        >
          <Icon as={LuGripVertical} size={15} />
        </span>
        <span className="whitespace-nowrap text-xs font-bold tracking-[.55px] text-admin-muted">
          SECTION {String(index + 1).padStart(2, '0')}
          {first && <span className="text-admin-accent" aria-hidden="true">*</span>}
        </span>
        <button
          type="button"
          onClick={() => controls.toggleOpen(section.id)}
          aria-expanded={open}
          aria-controls={bodyId}
          className={`min-w-0 flex-1 truncate rounded py-1 text-left text-sm font-bold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent ${
            section.title ? 'text-admin-strong' : 'text-admin-muted'
          }`}
        >
          {section.title || 'New section'}
        </button>
        {section.images.length > 0 && (
          <span className="hidden items-center gap-1 text-xs text-admin-muted sm:inline-flex" title={`${section.images.length} image(s)`}>
            <Icon as={FaImage} size={11} />{section.images.length}
          </span>
        )}
        {!section.visible && (
          <span className="hidden items-center gap-1 rounded-full bg-admin-draft-bg px-2 py-0.5 text-xs text-admin-body sm:inline-flex">
            <Icon as={FaEyeSlash} size={11} />Hidden
          </span>
        )}
        <button type="button" className={round} disabled={!movable || index < 2} aria-label={`Move section ${index + 1} up`} onClick={() => controls.move(section.id, -1)}>
          <Icon as={FaArrowUp} size={11} />
        </button>
        <button type="button" className={round} disabled={!movable || atEnd} aria-label={`Move section ${index + 1} down`} onClick={() => controls.move(section.id, 1)}>
          <Icon as={FaArrowDown} size={11} />
        </button>
        <button type="button" className={round} disabled={empty} aria-label={`Duplicate section ${index + 1}`} onClick={() => controls.duplicate(section.id)}>
          <Icon as={LuCopy} size={13} />
        </button>
        <button type="button" className={round} aria-label={open ? 'Collapse section' : 'Expand section'} aria-expanded={open} aria-controls={bodyId} onClick={() => controls.toggleOpen(section.id)}>
          <Icon as={FaChevronDown} size={11} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div id={bodyId} className="space-y-4 px-4 pb-4 pt-4">
          <div className="space-y-1.5">
            <label htmlFor={`${uid}-title`} className={label}>
              Section title <span className="text-admin-accent" aria-hidden="true">*</span>
              <span className={`ml-auto ${subLabel} ${section.title.length >= SECTION_TITLE_MAX ? 'text-admin-warn-text' : ''}`} aria-live="polite">
                {section.title.length}/{SECTION_TITLE_MAX}
              </span>
            </label>
            <input id={`${uid}-title`} className={fieldInput} maxLength={SECTION_TITLE_MAX} value={section.title}
              onChange={(e) => controls.update(section.id, { title: e.target.value })} aria-describedby={`${uid}-title-hint`} />
            <p id={`${uid}-title-hint`} className="text-xs text-admin-muted">Kept short so it never wraps in the Contents list.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${uid}-sub`} className={label}>Subtitle <span className={subLabel}>optional</span></label>
            <input id={`${uid}-sub`} className={fieldInput} placeholder="Supporting heading" value={section.subtitle}
              onChange={(e) => controls.update(section.id, { subtitle: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${uid}-body`} className={label}>Content</label>
            <RichTextEditor id={`${uid}-body`} label="Section content" value={section.html}
              onChange={(html) => controls.update(section.id, { html })} />
          </div>
          <div className="space-y-1.5">
            <span className={label}>Section images <span className={subLabel}>optional</span></span>
            <SectionImages section={section} sections={sections} />
          </div>
          <details className="group">
            <summary className="cursor-pointer text-xs text-admin-muted hover:text-admin-label focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">Link anchor</summary>
            <div className="mt-2 space-y-1.5">
              <label htmlFor={`${uid}-anchor`} className="sr-only">Link anchor</label>
              <input id={`${uid}-anchor`} className={fieldInput} value={section.anchor}
                onChange={(e) => controls.update(section.id, { anchor: e.target.value })}
                onBlur={() => controls.commitAnchor(section.id)} />
              <p className="text-xs text-admin-muted">Jump straight to this section with <code>#{section.anchor || 'anchor'}</code>. It follows the title until you edit it.</p>
            </div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-border pt-3.5">
            <label className="flex items-center gap-2.5 text-sm text-admin-body">
              <Switch checked={section.visible} disabled={first} label={`Show section ${index + 1} on the page`}
                onChange={(v) => controls.setVisible(section.id, v)} />
              Show on page
            </label>
            {!first && (
              <button type="button" onClick={() => controls.removeWithUndo(section.id)}
                className="inline-flex items-center gap-1.5 rounded text-xs text-admin-muted hover:text-admin-danger-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-admin-accent">
                <Icon as={FaTrashAlt} size={11} />Remove section
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
