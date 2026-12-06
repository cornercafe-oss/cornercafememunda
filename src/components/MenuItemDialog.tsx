import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import type { MenuCategory, MenuItem, MenuItemDraft } from '../types';
import { usesSizePrices } from '../lib/menuPricing';
import { toSafeAdminError, toSafeHttpsImageUrl } from '../lib/security';
import { validateMenuImageContent } from '../services/storageService';

type Props = {
  item: MenuItem | null;
  categories: MenuCategory[];
  defaultOrder: number;
  onClose: () => void;
  onSave: (draft: MenuItemDraft) => Promise<void>;
};

type ServingSize = 'full' | 'half' | 'quarter';

function priceInputValue(value: number | undefined) {
  return value && value > 0 ? String(value) : '';
}

function normalizePriceInput(value: string) {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole = '', ...decimalParts] = cleaned.split('.');
  const normalizedWhole = whole.replace(/^0+(?=\d)/, '');
  if (decimalParts.length === 0) return normalizedWhole;
  return `${normalizedWhole || '0'}.${decimalParts.join('').slice(0, 2)}`;
}

function priceNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function MenuItemDialog({ item, categories, defaultOrder, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<MenuItemDraft>(() =>
    item
      ? {
          name: item.name,
          categoryId: item.categoryId,
          category: item.category,
          price: item.price,
          sizePrices: item.sizePrices,
          description: item.description,
          imageUrl: item.imageUrl,
          imageKey: item.imageKey,
          imageFile: null,
          removeImage: false,
          available: item.available,
          isActive: item.isActive,
          displayOrder: item.displayOrder,
          vegetarian: item.vegetarian,
        }
      : {
          name: '',
          categoryId: '',
          category: '',
          price: 0,
          description: '',
          imageUrl: '',
          imageKey: null,
          imageFile: null,
          removeImage: false,
          available: true,
          isActive: true,
          displayOrder: defaultOrder,
          vegetarian: false,
        },
  );
  const [priceInput, setPriceInput] = useState(() => priceInputValue(item?.price));
  const [sizePriceInputs, setSizePriceInputs] = useState<Record<ServingSize, string>>(() => ({
    full: priceInputValue(item?.sizePrices?.full),
    half: priceInputValue(item?.sizePrices?.half),
    quarter: priceInputValue(item?.sizePrices?.quarter),
  }));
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

  const update = <K extends keyof MenuItemDraft>(key: K, value: MenuItemDraft[K]) => {
    setFormError('');
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const hasServingSizes = usesSizePrices(draft.category);

  const updateSizePrice = (key: 'full' | 'half' | 'quarter', value: number) => {
    setFormError('');
    setDraft((current) => ({
      ...current,
      price: key === 'full' ? value : current.price,
      sizePrices: {
        full: current.sizePrices?.full ?? current.price,
        half: current.sizePrices?.half ?? 0,
        quarter: current.sizePrices?.quarter ?? 0,
        [key]: value,
      },
    }));
  };

  const handlePriceInput = (value: string) => {
    const normalized = normalizePriceInput(value);
    setPriceInput(normalized);
    update('price', priceNumber(normalized));
  };

  const handleSizePriceInput = (key: ServingSize, value: string) => {
    const normalized = normalizePriceInput(value);
    setSizePriceInputs((current) => ({ ...current, [key]: normalized }));
    updateSizePrice(key, priceNumber(normalized));
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    try {
      await validateMenuImageContent(file);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Please choose a valid WebP, PNG, or JPEG image.');
      input.value = '';
      return;
    }

    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    const nextUrl = URL.createObjectURL(file);
    setPreviewObjectUrl(nextUrl);
    setImageError(false);
    setFormError('');
    setDraft((current) => ({
      ...current,
      imageFile: file,
      removeImage: false,
    }));
  };

  const handleRemoveImage = () => {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl(null);
    }
    setImageError(false);
    setDraft((current) => ({
      ...current,
      imageFile: null,
      imageUrl: '',
      removeImage: true,
    }));
  };

  const activePreviewUrl = previewObjectUrl || (draft.removeImage ? '' : toSafeHttpsImageUrl(draft.imageUrl));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const resolvedPrice = hasServingSizes ? draft.sizePrices?.full ?? 0 : draft.price;
    if (!draft.name.trim()) {
      setFormError('Enter a dish name.');
      return;
    }
    if (!draft.categoryId) {
      setFormError('Choose a category.');
      return;
    }
    if (!Number.isFinite(resolvedPrice) || resolvedPrice < 0) {
      setFormError('Enter a valid non-negative price.');
      return;
    }
    if (resolvedPrice > 100000) {
      setFormError('Price must be ₹100,000 or less.');
      return;
    }
    if (hasServingSizes && draft.sizePrices) {
      const { full, half, quarter } = draft.sizePrices;
      if (![full, half, quarter].every((value) => Number.isFinite(value) && value >= 0 && value <= 100000)) {
        setFormError('All serving-size prices must be between ₹0 and ₹100,000.');
        return;
      }
    }

    setFormError('');
    setBusy(true);
    try {
      await onSave({
        ...draft,
        price: resolvedPrice,
        sizePrices: hasServingSizes ? draft.sizePrices : undefined,
        name: draft.name.trim(),
        category: draft.category.trim(),
        description: draft.description.trim(),
        imageUrl: draft.imageUrl.trim(),
        displayOrder: Number.isFinite(draft.displayOrder) ? draft.displayOrder : 0,
      });
    } catch (reason) {
      setFormError(toSafeAdminError(reason, 'Could not save dish.'));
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
      <section className="item-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">MENU EDITOR</span>
            <h2 id="dialog-title">{item ? 'Edit dish' : 'Add a dish'}</h2>
            <p>Keep the details clear and appetising.</p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="field-row">
            <label className="field-label">
              Dish name
              <input
                autoFocus
                maxLength={80}
                required
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Chicken biriyani"
                disabled={busy}
              />
            </label>
            <label className="field-label">
              Display order <span className="field-optional">Optional</span>
              <input
                type="number"
                min={0}
                max={9999}
                step={1}
                value={draft.displayOrder}
                onChange={(e) => update('displayOrder', Number(e.target.value))}
                disabled={busy}
              />
            </label>
          </div>

          <div className={`field-row${hasServingSizes ? ' field-row-single' : ''}`}>
            <label className="field-label">
              Category
              <select
                required
                value={draft.categoryId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const chosen = categories.find((cat) => cat.id === nextId);
                  const categoryName = chosen?.name ?? '';
                  setFormError('');
                  if (usesSizePrices(categoryName)) {
                    const prices = draft.sizePrices ?? { full: draft.price, half: 0, quarter: 0 };
                    setSizePriceInputs({
                      full: priceInputValue(prices.full),
                      half: priceInputValue(prices.half),
                      quarter: priceInputValue(prices.quarter),
                    });
                  } else {
                    setPriceInput(priceInputValue(draft.price));
                  }
                  setDraft((current) => ({
                    ...current,
                    categoryId: nextId,
                    category: categoryName,
                    ...(usesSizePrices(categoryName)
                      ? { sizePrices: current.sizePrices ?? { full: current.price, half: 0, quarter: 0 } }
                      : {}),
                  }));
                }}
                aria-label="Dish category"
                disabled={busy}
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}{!cat.isActive ? ' (Hidden)' : ''}
                  </option>
                ))}
              </select>
            </label>
            {!hasServingSizes && (
              <label className="field-label">
                Price
                <span className="input-prefix">
                  <b>₹</b>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    maxLength={9}
                    value={priceInput}
                    onChange={(e) => handlePriceInput(e.target.value)}
                    disabled={busy}
                  />
                </span>
              </label>
            )}
          </div>

          {hasServingSizes && (
            <fieldset className="size-price-editor">
              <legend>Full, Half and Quarter prices</legend>
              <div className="size-price-fields">
                {([
                  ['full', 'Full (F)'],
                  ['half', 'Half (H)'],
                  ['quarter', 'Quarter (Q)'],
                ] as const).map(([key, label]) => (
                  <label className="field-label" key={key}>
                    {label}
                    <span className="input-prefix">
                      <b>₹</b>
                      <input
                        type="text"
                        inputMode="decimal"
                        required
                        maxLength={9}
                        value={sizePriceInputs[key]}
                        onChange={(e) => handleSizePriceInput(key, e.target.value)}
                        disabled={busy}
                      />
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <label className="field-label">
            Description <span className="field-optional">Optional</span>
            <textarea
              rows={3}
              maxLength={200}
              value={draft.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="A short, tasty description"
              disabled={busy}
            />
          </label>

          <div className="field-label">
            Dish photo <span className="field-optional">WebP, PNG or JPEG (max 5 MB)</span>
            <div className="image-upload-row">
              <label className="image-upload-button">
                {draft.imageFile ? <Upload size={15} /> : <ImagePlus size={15} />}
                <span>
                  {draft.imageFile
                    ? draft.imageFile.name
                    : activePreviewUrl
                      ? 'Replace photo'
                      : 'Upload dish photo'}
                </span>
                <input
                  type="file"
                  accept="image/webp,image/png,image/jpeg"
                  onChange={handleFileChange}
                  disabled={busy}
                  hidden
                />
              </label>
              {activePreviewUrl && (
                <button
                  type="button"
                  className="button-secondary image-remove-button"
                  onClick={handleRemoveImage}
                  disabled={busy}
                >
                  <Trash2 size={14} /> Remove
                </button>
              )}
            </div>
          </div>

          {activePreviewUrl && !imageError && (
            <img
              className="dialog-image-preview"
              src={activePreviewUrl}
              alt="Dish preview"
              onError={() => setImageError(true)}
            />
          )}

          <div className="editor-options">
            <label className="check-option">
              <input
                type="checkbox"
                checked={draft.vegetarian}
                onChange={(e) => update('vegetarian', e.target.checked)}
                disabled={busy}
              />
              <span className="veg-dot" />
              Vegetarian
            </label>
            <label className="check-option">
              <input
                type="checkbox"
                checked={draft.available}
                onChange={(e) => update('available', e.target.checked)}
                disabled={busy}
              />
              Available to customers
            </label>
            <label className="check-option">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => update('isActive', e.target.checked)}
                disabled={busy}
              />
              Active on menu
            </label>
          </div>

          {formError && <p className="category-error" role="alert">{formError}</p>}

          <div className="dialog-actions">
            <button className="button-secondary" type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="button-primary" type="submit" disabled={busy}>
              {busy
                ? draft.imageFile
                  ? 'Uploading & saving…'
                  : 'Saving…'
                : item
                  ? 'Save changes'
                  : 'Add to menu'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
