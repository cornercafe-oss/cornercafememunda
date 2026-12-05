import { useEffect, useState, type FormEvent } from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { MenuItem, MenuItemDraft } from '../types';

type Props = { item: MenuItem | null; categories: string[]; onClose: () => void; onSave: (draft: MenuItemDraft) => void };
const blank: MenuItemDraft = { name: '', category: '', price: 0, description: '', image: '', available: true, vegetarian: false };

export function MenuItemDialog({ item, categories, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<MenuItemDraft>(item ? { ...item } : blank);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = ''; };
  }, [onClose]);

  const update = <K extends keyof MenuItemDraft>(key: K, value: MenuItemDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({ ...draft, name: draft.name.trim(), category: draft.category.trim(), description: draft.description.trim(), image: draft.image.trim() });
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="item-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading"><div><span className="eyebrow">MENU EDITOR</span><h2 id="dialog-title">{item ? 'Edit dish' : 'Add a dish'}</h2><p>Keep the details clear and appetising.</p></div><button className="icon-button" type="button" onClick={onClose} aria-label="Close editor"><X size={19} /></button></div>
        <form onSubmit={submit}>
          <label className="field-label">Dish name<input autoFocus maxLength={55} required value={draft.name} onChange={(e) => update('name', e.target.value)} placeholder="e.g. Chicken biriyani" /></label>
          <div className="field-row">
            <label className="field-label">Category<select required value={draft.category} onChange={(e) => update('category', e.target.value)} aria-label="Dish category"><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
            <label className="field-label">Price <span className="input-prefix"><b>₹</b><input type="number" required min="1" max="100000" step="1" value={draft.price || ''} onChange={(e) => update('price', Number(e.target.value))} placeholder="0" /></span></label>
          </div>
          <label className="field-label">Description <span className="field-optional">Optional</span><textarea rows={3} maxLength={120} value={draft.description} onChange={(e) => update('description', e.target.value)} placeholder="A short, tasty description" /></label>
          <label className="field-label">Photo URL <span className="field-optional">Optional</span><span className="image-input"><ImagePlus size={17} /><input type="url" value={draft.image} onChange={(e) => { update('image', e.target.value); setImageError(false); }} placeholder="https://example.com/dish.jpg" /></span></label>
          {draft.image && !imageError && <img className="dialog-image-preview" src={draft.image} alt="Dish preview" onError={() => setImageError(true)} />}
          <div className="editor-options"><label className="check-option"><input type="checkbox" checked={draft.vegetarian} onChange={(e) => update('vegetarian', e.target.checked)} /><span className="veg-dot" />Vegetarian</label><label className="check-option"><input type="checkbox" checked={draft.available} onChange={(e) => update('available', e.target.checked)} />Available to customers</label></div>
          <div className="dialog-actions"><button className="button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button-primary" type="submit">{item ? 'Save changes' : 'Add to menu'}</button></div>
        </form>
      </section>
    </div>
  );
}
