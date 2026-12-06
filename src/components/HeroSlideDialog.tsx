import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Upload, X } from 'lucide-react';
import { toSafeAdminError, toSafeHttpsImageUrl } from '../lib/security';
import { validateMenuImageContent } from '../services/storageService';
import type { HeroSlide, HeroSlideDraft, SlidePlacement } from '../types';

type Props = {
  slide: HeroSlide | null;
  placement: SlidePlacement;
  defaultOrder: number;
  onClose: () => void;
  onSave: (draft: HeroSlideDraft) => Promise<void>;
};

export function HeroSlideDialog({ slide, placement, defaultOrder, onClose, onSave }: Props) {
  const effectivePlacement = slide?.placement ?? placement;
  const isStory = effectivePlacement === 'story';
  const [title, setTitle] = useState(slide?.title ?? '');
  const [displayOrder, setDisplayOrder] = useState(slide?.displayOrder ?? defaultOrder);
  const [isActive, setIsActive] = useState(slide?.isActive ?? true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [busy, onClose]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    try {
      await validateMenuImageContent(file);
    } catch (reason) {
      setFormError(
        reason instanceof Error
          ? reason.message
          : 'Please choose a valid WebP, PNG, or JPEG image.',
      );
      input.value = '';
      return;
    }

    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(URL.createObjectURL(file));
    setImageError(false);
    setFormError('');
    setImageFile(file);
  };

  const activePreviewUrl = previewObjectUrl || toSafeHttpsImageUrl(slide?.imageUrl);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError(isStory ? 'Enter a dish or photo title.' : 'Enter a banner title.');
      return;
    }
    if (!slide && !imageFile) {
      setFormError('Choose an image to upload for this slide.');
      return;
    }

    setFormError('');
    setBusy(true);
    try {
      await onSave({
        title: trimmedTitle,
        imageUrl: slide?.imageUrl ?? '',
        imageKey: slide?.imageKey ?? null,
        imageFile,
        placement: effectivePlacement,
        displayOrder: Number.isFinite(displayOrder) ? displayOrder : 0,
        isActive,
      });
    } catch (reason) {
      setFormError(
        toSafeAdminError(
          reason,
          isStory ? 'Could not save Story Line photo.' : 'Could not save banner.',
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="item-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hero-dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">
              {isStory ? 'STORY LINE FOOD SHOWCASE' : 'HERO BANNERS & OFFERS'}
            </span>
            <h2 id="hero-dialog-title">
              {isStory
                ? slide
                  ? 'Edit Story Line photo'
                  : 'Add Story Line photo'
                : slide
                  ? 'Edit banner'
                  : 'Add offer or banner'}
            </h2>
            <p>
              {isStory
                ? 'Add or update food photos shown in the bottom Story Line carousel.'
                : 'Upload promotional offers or cafe photos for the homepage slideshow.'}
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label={isStory ? 'Close Story Line editor' : 'Close banner editor'}
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="field-row">
            <label className="field-label">
              {isStory ? 'Dish or photo title' : 'Banner title'}
              <input
                autoFocus
                maxLength={80}
                required
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setFormError('');
                }}
                placeholder={isStory ? 'e.g. Peri-Peri Al Faham' : 'e.g. Weekend Al Faham Offer'}
                disabled={busy}
              />
            </label>
            <label className="field-label">
              Display order <span className="field-optional">Optional</span>
              <input
                type="number"
                min={0}
                max={10000}
                step={1}
                value={displayOrder}
                onChange={(event) => setDisplayOrder(Number(event.target.value))}
                disabled={busy}
              />
            </label>
          </div>

          <div className="field-label">
            Banner photo <span className="field-optional">WebP, PNG or JPEG (max 5 MB)</span>
            <div className="image-upload-row">
              <label className="image-upload-button">
                {imageFile ? <Upload size={15} /> : <ImagePlus size={15} />}
                <span>
                  {imageFile
                    ? imageFile.name
                    : activePreviewUrl
                      ? 'Replace banner image'
                      : 'Upload banner image'}
                </span>
                <input
                  type="file"
                  accept="image/webp,image/png,image/jpeg"
                  onChange={handleFileChange}
                  disabled={busy}
                  hidden
                />
              </label>
            </div>
          </div>

          {activePreviewUrl && !imageError && (
            <img
              className="dialog-image-preview"
              src={activePreviewUrl}
              alt="Banner preview"
              onError={() => setImageError(true)}
            />
          )}

          <div className="editor-options">
            <label className="check-option">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                disabled={busy}
              />
              {isStory ? 'Visible in Story Line' : 'Visible on customer homepage'}
            </label>
          </div>

          {formError && (
            <p className="category-error" role="alert">
              {formError}
            </p>
          )}

          <div className="dialog-actions">
            <button className="button-secondary" type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="button-primary" type="submit" disabled={busy}>
              {busy
                ? imageFile
                  ? 'Uploading & saving…'
                  : 'Saving…'
                : slide
                  ? 'Save changes'
                  : isStory
                    ? 'Add photo'
                    : 'Add banner'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
