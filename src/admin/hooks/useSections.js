import { useCallback, useState } from 'react';
import { MAX_SECTIONS, SECTION_TITLE_MAX, isEmptySection, newId, newSection, withPlaceholder } from '../../lib/sections';
import { uniqueAnchor } from '../../lib/uniqueAnchor';
import { slugify } from '../../lib/validation';

// Section CRUD over an array that lives in the editor's form. Keeps the trailing placeholder,
// the anchors unique, and the first section in place (it can't move, hide or be removed).
export function useSections(sections, setSections) {
  const [openId, setOpenId] = useState(() => sections[0]?.id ?? null);

  const apply = useCallback((fn) => setSections((prev) => withPlaceholder(fn(prev))), [setSections]);
  const othersAnchors = (list, id) => list.filter((s) => s.id !== id).map((s) => s.anchor);

  const update = useCallback(
    (id, patch) =>
      apply((list) =>
        list.map((s) => {
          if (s.id !== id) return s;
          const next = { ...s, ...patch };
          if ('title' in patch && !s.manual) next.anchor = patch.title.trim() ? uniqueAnchor(patch.title, othersAnchors(list, id)) : '';
          if ('anchor' in patch) next.manual = true;
          return next;
        })
      ),
    [apply]
  );

  // Called when the anchor field loses focus: tidy what was typed and keep it unique.
  const commitAnchor = useCallback(
    (id) =>
      apply((list) =>
        list.map((s) => {
          if (s.id !== id) return s;
          const base = slugify(s.anchor) || slugify(s.title);
          return { ...s, anchor: base ? uniqueAnchor(base, othersAnchors(list, id)) : '', manual: Boolean(slugify(s.anchor)) };
        })
      ),
    [apply]
  );

  const toggleOpen = useCallback((id) => setOpenId((cur) => (cur === id ? null : id)), []);
  const collapseAll = useCallback(() => setOpenId(null), []);

  const moveTo = useCallback(
    (id, to) =>
      apply((list) => {
        const from = list.findIndex((s) => s.id === id);
        const target = Math.max(1, Math.min(to, list.length - 2));
        if (from < 1 || isEmptySection(list[from]) || from === target) return list;
        const copy = [...list];
        const [item] = copy.splice(from, 1);
        copy.splice(target, 0, item);
        return copy;
      }),
    [apply]
  );
  const move = useCallback(
    (id, delta) => apply((list) => {
      const from = list.findIndex((s) => s.id === id);
      const target = from + delta;
      if (from < 1 || target < 1 || target > list.length - 2 || isEmptySection(list[from])) return list;
      const copy = [...list];
      [copy[from], copy[target]] = [copy[target], copy[from]];
      return copy;
    }),
    [apply]
  );

  const duplicate = useCallback(
    (id) =>
      apply((list) => {
        const at = list.findIndex((s) => s.id === id);
        if (at < 0 || list.length > MAX_SECTIONS) return list;
        const src = list[at];
        const title = `${src.title} copy`.slice(0, SECTION_TITLE_MAX);
        const copy = {
          ...src,
          id: newId(),
          title,
          images: src.images.map((m) => ({ ...m })),
          anchor: uniqueAnchor(title, list.map((s) => s.anchor)),
          manual: false,
        };
        return [...list.slice(0, at + 1), copy, ...list.slice(at + 1)];
      }),
    [apply]
  );

  // Returns what is needed to undo: { section, index }. Read from the current list, not inside the
  // state updater (React runs updaters later, so nothing could be returned from there).
  const remove = (id) => {
    const index = sections.findIndex((s) => s.id === id);
    if (index < 1) return null;
    const undo = { section: sections[index], index };
    apply((list) => list.filter((s) => s.id !== id));
    return undo;
  };
  const restore = useCallback(
    ({ section, index }) => apply((list) => [...list.slice(0, index), section, ...list.slice(index)]),
    [apply]
  );

  const add = useCallback(() => {
    const section = newSection({ title: 'New section' });
    apply((list) => {
      const last = list[list.length - 1];
      section.anchor = uniqueAnchor(section.title, list.map((s) => s.anchor));
      return last && isEmptySection(last) ? [...list.slice(0, -1), section] : [...list, section];
    });
    setOpenId(section.id);
    return section.id;
  }, [apply]);

  const setVisible = useCallback((id, visible) => update(id, { visible }), [update]);

  const addImage = useCallback(
    (id, image) => apply((list) => list.map((s) => (s.id === id ? { ...s, images: [...s.images, { caption: '', alt: '', ...image }] } : s))),
    [apply]
  );
  const updateImage = useCallback(
    (id, index, patch) =>
      apply((list) => list.map((s) => (s.id === id ? { ...s, images: s.images.map((m, i) => (i === index ? { ...m, ...patch } : m)) } : s))),
    [apply]
  );
  const removeImage = (id, index) => {
    const image = sections.find((s) => s.id === id)?.images[index];
    if (!image) return null;
    apply((list) => list.map((s) => (s.id === id ? { ...s, images: s.images.filter((_, i) => i !== index) } : s)));
    return { image, index };
  };
  const restoreImage = useCallback(
    (id, { image, index }) =>
      apply((list) => list.map((s) => (s.id === id ? { ...s, images: [...s.images.slice(0, index), image, ...s.images.slice(index)] } : s))),
    [apply]
  );

  return {
    openId, setOpenId, toggleOpen, collapseAll,
    update, commitAnchor, move, moveTo, duplicate, remove, restore, add, setVisible,
    addImage, updateImage, removeImage, restoreImage,
  };
}
