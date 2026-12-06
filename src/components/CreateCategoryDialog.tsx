import { useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, X } from 'lucide-react';

type Props = { categories: string[]; onClose: () => void; onSave: (name: string) => void };

export function CreateCategoryDialog({ categories, onClose, onSave }: Props) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = ''; };
  }, [onClose]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const category = name.trim();
    if (!category) {
      setError('Enter a category name.');
      return;
    }
    if (categories.some((existing) => existing.toLocaleLowerCase() === category.toLocaleLowerCase())) {
      setError('This category already exists.');
      return;
    }
    onSave(category);
  };

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="item-dialog category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title">
        <div className="dialog-heading"><div><span className="eyebrow">MENU ORGANIZER</span><h2 id="category-dialog-title">Create a category</h2><p>Add a category for your new dishes.</p></div><button className="icon-button" type="button" onClick={onClose} aria-label="Close category dialog"><X size={19} /></button></div>
        <form onSubmit={submit}>
          <label className="field-label">Category name<input autoFocus maxLength={40} required value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="e.g. Desserts" /></label>
          {error && <p className="category-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button className="button-secondary" type="button" onClick={onClose}>Cancel</button><button className="button-primary" type="submit"><FolderPlus size={15} />Create category</button></div>
        </form>
      </section>
    </div>
  );
}
