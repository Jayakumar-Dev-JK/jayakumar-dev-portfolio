import React from 'react';
import { Link } from 'react-router-dom';
import { FaArrowDown, FaArrowUp, FaTimes } from 'react-icons/fa';
import { LINK_TYPES, PROJECT_TYPES, parseVideoUrl, videoEmbedUrl, videoFileUrl } from '../../lib/validation';
import { fitImageUrl } from '../../lib/images';
import { Banner, Field, Icon, inputClass, SegmentedControl, smallButtonClass } from '../ui';
import { MediaPicker, UploadButton } from '../MediaAdmin';

// The "Project details" tab: everything about the project except its page content (that is the
// "Project overview" tab). All the fields the old single-page editor had are still here.
export default function ProjectDetailsForm({
  form, errors, errorProps, update, setForm, onTitle, onType, setCategory, setSlugTouched, slugify,
  typeCategories, pageAddress, slugChangesLiveAddress, stored,
  addGalleryImage, updateGalleryAlt, moveGalleryImage, updateLink, children,
}) {
  return (
    <div className="space-y-5">
      <Field id="title" label="Title" required error={errors.title}>
        <input id="title" className={inputClass} value={form.title} onChange={(e) => onTitle(e.target.value)} {...errorProps('title')} />
      </Field>
      <Field id="slug" label="Slug (page address)" required hint={`This project's page: ${pageAddress}. Lowercase letters, numbers and hyphens.`} error={errors.slug}>
        <input
          id="slug"
          className={inputClass}
          value={form.slug}
          onChange={(e) => {
            setSlugTouched(true);
            update('slug', e.target.value);
          }}
          onBlur={() => update('slug', slugify(form.slug))}
          {...errorProps('slug')}
        />
      </Field>
      {slugChangesLiveAddress && (
        <Banner tone="warn" className="">
          This project is live at <strong>/projects/{stored.slug}</strong>. Saving a new slug moves the page to{' '}
          <strong>/projects/{form.slug}</strong>. The old address keeps working: visitors and Google are redirected
          to the new one.
        </Banner>
      )}

      <fieldset id="type-group" tabIndex={-1} className="focus-visible:outline-none">
        <legend className="mb-1 text-sm font-medium text-slate-200">
          Type<span className="text-teal-300"> *</span>
        </legend>
        <div className="flex gap-4">
          {PROJECT_TYPES.map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm">
              <input type="radio" name="type" value={t} checked={form.type === t} onChange={() => onType(t)} className="h-4 w-4 accent-teal-400" />
              {t}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset id="category-group" tabIndex={-1} aria-describedby={errors.categoryIds ? 'categoryIds-error' : undefined} className="focus-visible:outline-none">
        <legend className="mb-1 text-sm font-medium text-slate-200">
          Category<span className="text-teal-300"> *</span>
        </legend>
        {typeCategories.length === 0 ? (
          <p className="text-xs text-admin-muted">
            No categories for this type yet. <Link to="/admin/categories" className="underline">Manage categories</Link>
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {typeCategories.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input type="radio" name="category" checked={form.categoryIds[0] === c.id} onChange={() => setCategory(c.id)} className="h-4 w-4 accent-teal-400" />
                {c.name}
                {!c.active && <span className="text-xs text-admin-muted">(inactive)</span>}
              </label>
            ))}
          </div>
        )}
        {form.categoryIds.length > 1 && (
          <p className="mt-1 text-xs text-admin-muted">
            This project has {form.categoryIds.length} categories. Choosing one here replaces them all.
          </p>
        )}
        {errors.categoryIds && <p id="categoryIds-error" className="mt-1 text-xs text-red-300">{errors.categoryIds}</p>}
      </fieldset>

      <div>
        <p className="mb-1 text-sm font-medium text-slate-200">When the card is clicked</p>
        <SegmentedControl
          ariaLabel="When the card is clicked"
          value={form.display}
          onChange={(value) => update('display', value)}
          options={[
            { value: 'link', label: 'Open project page' },
            { value: 'gallery', label: 'Show post popup' },
          ]}
        />
        <p className="mt-1 text-xs text-admin-muted">
          {form.display === 'gallery'
            ? 'Opens an Instagram-style popup with the images below, with a link to the full page. The project still has its own page. Good for posters and banners.'
            : "Opens the project's own page, which shows the description, images and your links."}
        </p>
      </div>

      {form.display === 'gallery' && (
        <fieldset id="gallery-section" tabIndex={-1} aria-describedby={errors.gallery ? 'gallery-error' : undefined} className="focus-visible:outline-none">
          <legend className="mb-1 text-sm font-medium text-slate-200">
            Post images<span className="text-teal-300"> *</span>
          </legend>
          <p className="mb-3 text-xs text-admin-muted">
            Shown as a carousel, in this order. Any size works; portrait 4:5 (1080 × 1350 px) fits the popup best.
          </p>
          {form.gallery.length > 0 && (
            <ul className="mb-3 space-y-2">
              {form.gallery.map((img, i) => (
                <li key={img.url} className="flex items-center gap-3 rounded-md border border-slate-700/70 p-2">
                  <img src={fitImageUrl(img.url, 160)} alt="" className="h-16 w-16 shrink-0 rounded bg-slate-950 object-contain" />
                  <input
                    id={`gallery-alt-${i}`}
                    aria-label={`Alt text for image ${i + 1}`}
                    placeholder="Alt text (describe the image)"
                    className={inputClass}
                    value={img.alt}
                    onChange={(e) => updateGalleryAlt(i, e.target.value)}
                  />
                  <div className="flex shrink-0 gap-1">
                    <button type="button" className={smallButtonClass.secondary} disabled={i === 0}
                      onClick={() => moveGalleryImage(i, -1)} aria-label={`Move image ${i + 1} up`}><Icon as={FaArrowUp} size={11} /></button>
                    <button type="button" className={smallButtonClass.secondary} disabled={i === form.gallery.length - 1}
                      onClick={() => moveGalleryImage(i, 1)} aria-label={`Move image ${i + 1} down`}><Icon as={FaArrowDown} size={11} /></button>
                    <button type="button" className={smallButtonClass.danger}
                      onClick={() => update('gallery', form.gallery.filter((_, x) => x !== i))} aria-label={`Remove image ${i + 1}`}><Icon as={FaTimes} size={11} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-start gap-4">
            <UploadButton type="image" label="Upload images" multiple onUploaded={addGalleryImage} />
            <MediaPicker type="image" onPick={addGalleryImage} />
          </div>
          {errors.gallery && <p id="gallery-error" className="mt-1 text-xs text-red-300">{errors.gallery}</p>}
        </fieldset>
      )}

      <Field id="shortDescription" label="Short description" required hint="Shown on the project card and used as the description in Google. Aim for 70-160 characters." error={errors.shortDescription}>
        <textarea id="shortDescription" rows={2} className={inputClass} value={form.shortDescription}
          onChange={(e) => update('shortDescription', e.target.value)} {...errorProps('shortDescription')} />
      </Field>
      <Field id="description" label="Description" hint="The original single description. It is the starting text of the Project Overview section; after that, edit the content on the Project overview tab. Leave a blank line between paragraphs." error={errors.description}>
        <textarea id="description" rows={6} className={inputClass} value={form.description}
          onChange={(e) => update('description', e.target.value)} {...errorProps('description')} />
      </Field>
      <Field id="techStack" label="Tools / tech stack" hint="Comma-separated, e.g. Figma, UI Design, Prototyping." error={errors.techStack}>
        <input id="techStack" className={inputClass} value={form.techStackText}
          onChange={(e) => update('techStackText', e.target.value)} {...errorProps('techStack')} />
      </Field>

      <Field id="coverUrl" label="Cover image URL" hint={form.display === 'gallery'
          ? 'Optional for posts: the first post image is used if this is empty. Shown on the card.'
          : 'Use a 16:9 image, ideally 1600 × 900 px (at least 1280 × 720). Upload, choose from the library, or paste an https:// URL. Required to publish.'} error={errors.coverUrl}>
        <input id="coverUrl" type="url" className={inputClass} value={form.coverUrl}
          onChange={(e) => update('coverUrl', e.target.value)} {...errorProps('coverUrl')} />
      </Field>
      <div className="flex flex-wrap items-start gap-4">
        <UploadButton type="image" label="Upload image"
          onUploaded={(item) => setForm((f) => ({ ...f, coverUrl: item.url, coverAlt: f.coverAlt || item.altText }))} />
        <MediaPicker type="image"
          onPick={(item) => setForm((f) => ({ ...f, coverUrl: item.url, coverAlt: f.coverAlt || item.altText }))} />
      </div>
      <Field id="coverAlt" label="Cover image alt text" hint="Describe the image for screen readers. Required to publish." error={errors.coverAlt}>
        <input id="coverAlt" className={inputClass} value={form.coverAlt}
          onChange={(e) => update('coverAlt', e.target.value)} {...errorProps('coverAlt')} />
      </Field>

      <Field id="videoUrl" label="Video link" hint="Optional. Paste a YouTube or Vimeo link, or upload a video. Shown as the first slide of the post popup." error={errors.videoUrl}>
        <input id="videoUrl" type="url" className={inputClass} value={form.videoUrl}
          onChange={(e) => update('videoUrl', e.target.value)} {...errorProps('videoUrl')} />
      </Field>
      <div className="flex flex-wrap items-start gap-4">
        <UploadButton type="video" label="Upload video" onUploaded={(item) => update('videoUrl', item.url)} />
        <MediaPicker type="video" onPick={(item) => update('videoUrl', item.url)} />
      </div>
      {videoFileUrl(parseVideoUrl(form.videoUrl)) && (
        <video src={videoFileUrl(parseVideoUrl(form.videoUrl))} controls preload="metadata" className="aspect-video w-full rounded-md border border-slate-700 bg-black" />
      )}
      {videoEmbedUrl(parseVideoUrl(form.videoUrl)) && (
        <div className="aspect-video overflow-hidden rounded-md border border-slate-700">
          <iframe
            title="Video preview"
            src={videoEmbedUrl(parseVideoUrl(form.videoUrl))}
            className="h-full w-full"
            loading="lazy"
            allow="encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}

      <Field id="projectUrl" label="Primary link" hint="Shown as the 'View project' button on the project page: live site, Figma, Behance… https:// only. Leave it empty and the first additional link becomes the primary button." error={errors.projectUrl}>
        <input id="projectUrl" type="url" className={inputClass} value={form.projectUrl}
          onChange={(e) => update('projectUrl', e.target.value)} {...errorProps('projectUrl')} />
      </Field>

      <fieldset id="links-section" tabIndex={-1} className="focus-visible:outline-none">
        <legend className="mb-2 text-sm font-medium text-slate-200">Additional links</legend>
        <div className="space-y-3">
          {form.links.map((link, i) => (
            <div key={i}>
              <div className="grid gap-2 sm:grid-cols-[1fr_9rem_2fr_auto]">
                <input aria-label={`Link ${i + 1} label`} placeholder="Label" className={inputClass} value={link.label}
                  onChange={(e) => updateLink(i, 'label', e.target.value)} />
                <select aria-label={`Link ${i + 1} type`} className={inputClass} value={link.type}
                  onChange={(e) => updateLink(i, 'type', e.target.value)}>
                  {LINK_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input id={`link-${i}-url`} aria-label={`Link ${i + 1} URL`} type="url" placeholder="https://" className={inputClass} value={link.url}
                  onChange={(e) => updateLink(i, 'url', e.target.value)} />
                <button type="button" className={smallButtonClass.danger}
                  onClick={() => update('links', form.links.filter((_, x) => x !== i))}>
                  Remove
                </button>
              </div>
              {errors[`link-${i}`] && <p className="mt-1 text-xs text-red-300">{errors[`link-${i}`]}</p>}
            </div>
          ))}
        </div>
        {errors.links && <p className="mt-1 text-xs text-red-300">{errors.links}</p>}
        <button type="button" className={`${smallButtonClass.secondary} mt-3`}
          onClick={() => update('links', [...form.links, { label: '', type: LINK_TYPES[0], url: '' }])}>
          Add link
        </button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="sortOrder" label="Sort order" hint="Lower numbers appear first." error={errors.sortOrder}>
          <input id="sortOrder" type="number" className={inputClass} value={form.sortOrder}
            onChange={(e) => update('sortOrder', e.target.value)} {...errorProps('sortOrder')} />
        </Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm">
          <input type="checkbox" checked={form.featured} onChange={(e) => update('featured', e.target.checked)} className="h-4 w-4 accent-teal-400" />
          Featured (shown first)
        </label>
      </div>
      {children}
    </div>
  );
}
