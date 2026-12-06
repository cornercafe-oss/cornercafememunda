import { useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, Save, X } from 'lucide-react';
import { toSafeAdminError } from '../lib/security';
import type { CategoryDraft, MenuCategory } from '../types';

type Props = {
  category: MenuCategory | null;
  categories: MenuCategory[];
  defaultOrder: number;
  onClose: () => void;
  onSave: (draft: CategoryDraft) => Promise<void>;
};

export function CategoryDialog({ category, categories, defaultOrder, onClose, onSave }: Props) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [displayOrder, setDisplayOrder] = useState(category?.displayOrder ?? defaultOrder);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [error, setError] = useState('');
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

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = name.trim();
    if (!normalized) {
      setError('Enter a category name.');
      return;
    }

    const duplicate = categories.some(
      (existing) =>
        existing.id !== category?.id &&
        existing.name.toLocaleLowerCase() === normalized.toLocaleLowerCase(),
    );
    if (duplicate) {
      setError('This category already exists.');
      return;
    }

    setError('');
    setBusy(true);
    try {
      await onSave({
        name: normalized,
        description: description.trim(),
        displayOrder: Number.isFinite(displayOrder) ? displayOrder : 0,
        isActive,
      });
    } catch (reason) {
      setError(toSafeAdminError(reason, 'Could not save category.'));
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
        className="item-dialog category-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">MENU ORGANIZER</span>
            <h2 id="category-dialog-title">{category ? 'Edit category' : 'Create a category'}</h2>
            <p>
              {category
                ? 'Update the category details and menu position.'
                : 'Add a category for your dishes.'}
            </p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close category dialog"
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="field-row">
            <label className="field-label">
              Category name
              <input
                autoFocus
                maxLength={60}
                required
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError('');
                }}
                placeholder="e.g. Desserts"
                disabled={busy}
              />
            </label>
            <label className="field-label">
              Display order
              <input
                type="number"
                min={0}
                max={9999}
                step={1}
                value={displayOrder}
                onChange={(event) => setDisplayOrder(Number(event.target.value))}
                disabled={busy}
              />
            </label>
          </div>

          <label className="field-label">
            Description <span className="field-optional">Optional</span>
            <textarea
              rows={2}
              maxLength={140}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Short note about this category"
              disabled={busy}
            />
          </label>

          <div className="editor-options">
            <label className="check-option">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                disabled={busy}
              />
              Visible on customer menu
            </label>
          </div>

          {error && (
            <p className="category-error" role="alert">
              {error}
            </p>
          )}

          <div className="dialog-actions">
            <button className="button-secondary" type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="button-primary" type="submit" disabled={busy}>
              {category ? <Save size={15} /> : <FolderPlus size={15} />}
              {busy ? 'Saving…' : category ? 'Save category' : 'Create category'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
