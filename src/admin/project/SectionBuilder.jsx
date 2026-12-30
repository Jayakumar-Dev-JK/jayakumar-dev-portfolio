import React, { useState } from 'react';
import { FaPlus } from 'react-icons/fa';
import { MAX_SECTIONS } from '../../lib/sections';
import { useSections } from '../hooks/useSections';
import { buttonClass, Icon, smallButtonClass, useToast } from '../ui';
import SectionCard from './SectionCard';

// The "Project overview" tab: an ordered list of sections. Edits stay in the editor's form and are
// saved only with Save changes or Publish.
export default function SectionBuilder({ sections: list, setSections, addFocusRef }) {
  const sections = useSections(list, setSections);
  const { show } = useToast();
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);

  const removeWithUndo = (id) => {
    const undo = sections.remove(id);
    if (undo) show({ text: 'Section removed', tone: 'info', action: { label: 'Undo', onClick: () => sections.restore(undo) } });
  };
  const controls = { ...sections, removeWithUndo };

  const drag = {
    dragId,
    overId,
    start: (id) => (e) => {
      setDragId(id);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
      const card = e.currentTarget.closest('li');
      if (card) e.dataTransfer.setDragImage(card, 20, 20);
    },
    over: (id) => (e) => {
      if (!dragId || dragId === id) return;
      e.preventDefault();
      setOverId(id);
    },
    drop: (id) => (e) => {
      if (!dragId) return;
      e.preventDefault();
      sections.moveTo(dragId, list.findIndex((s) => s.id === id));
      setDragId(null);
      setOverId(null);
    },
    end: () => {
      setDragId(null);
      setOverId(null);
    },
  };

  const add = () => {
    const id = sections.add();
    setTimeout(() => document.getElementById(`section-${id}-title`)?.focus(), 0);
  };
  const anyOpen = sections.openId != null;

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-admin-label">Sections</h2>
          <p className="mt-0.5 text-xs text-admin-muted">
            Each section becomes a heading on the project page and an entry in Contents. Images are optional.
          </p>
        </div>
        <button type="button" className={smallButtonClass.secondary} disabled={!anyOpen} onClick={sections.collapseAll}>
          Collapse all
        </button>
      </div>
      <ol className="space-y-3" aria-label="Sections">
        {list.map((section, index) => (
          <SectionCard key={section.id} section={section} index={index} count={list.length}
            sections={sections} controls={controls} drag={drag} />
        ))}
      </ol>
      <div className="flex justify-end">
        <button type="button" ref={addFocusRef} className={buttonClass.secondary} disabled={list.length > MAX_SECTIONS} onClick={add}>
          <Icon as={FaPlus} size={11} />Add section
        </button>
      </div>
    </div>
  );
}
