import React from 'react';
import { FaTimes } from 'react-icons/fa';
import { fitImageUrl } from '../../lib/images';
import { Icon, inputClass, smallButtonClass, useToast } from '../ui';
import { MediaPicker, UploadButton } from '../MediaAdmin';

// Optional images for one section. Alt text and captions are recommended, never required.
export default function SectionImages({ section, sections }) {
  const { show } = useToast();
  const { id, images } = section;

  const remove = (index) => {
    const undo = sections.removeImage(id, index);
    if (undo) show({ text: 'Image removed', tone: 'info', action: { label: 'Undo', onClick: () => sections.restoreImage(id, undo) } });
  };
  const add = (item) => sections.addImage(id, { url: item.url, alt: item.altText || '' });

  return (
    <div>
      {images.length > 0 && (
        <ul className="mb-3 space-y-2">
          {images.map((img, i) => (
            <li key={`${img.url}-${i}`} className="grid grid-cols-[96px_minmax(0,1fr)_auto] items-start gap-3 rounded-[5px] border border-admin-border bg-admin-input p-2.5 max-md:grid-cols-[minmax(0,1fr)_auto]">
              <img src={fitImageUrl(img.url, 240)} alt="" className="h-16 w-24 rounded border border-admin-border bg-slate-950 object-cover max-md:col-span-2 max-md:h-32 max-md:w-full" />
              <div className="min-w-0 space-y-2">
                <input aria-label={`Alt text for image ${i + 1}`} placeholder="Alt text: describe the image" className={inputClass}
                  value={img.alt} onChange={(e) => sections.updateImage(id, i, { alt: e.target.value })} />
                <input aria-label={`Caption for image ${i + 1}`} placeholder="Caption (optional)" className={inputClass}
                  value={img.caption} onChange={(e) => sections.updateImage(id, i, { caption: e.target.value })} />
              </div>
              <button type="button" className={smallButtonClass.danger} aria-label={`Remove image ${i + 1}`} onClick={() => remove(i)}>
                <Icon as={FaTimes} size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-start gap-4 rounded-[5px] border border-dashed border-admin-border bg-admin-input p-3">
        <p className="min-w-[10rem] flex-1 self-center text-sm text-admin-muted">Screens, flows or mockups. Two or more sit side by side.</p>
        <UploadButton type="image" label="Upload images" multiple onUploaded={add} />
        <MediaPicker type="image" onPick={add} />
      </div>
    </div>
  );
}
