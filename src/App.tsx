import { useCallback, useState } from 'react';
import { AdminPage } from './pages/AdminPage';
import { MenuPage } from './pages/MenuPage';
import { MenuItemDialog } from './components/MenuItemDialog';
import { CreateCategoryDialog } from './components/CreateCategoryDialog';
import { Toast } from './components/Toast';
import { readCategories, readMenu, saveCategories, saveMenu } from './lib/menuStorage';
import type { MenuItem, MenuItemDraft } from './types';

export default function App() {
  const [menu, setMenu] = useState<MenuItem[]>(readMenu);
  const [categories, setCategories] = useState<string[]>(() => readCategories(menu));
  const [view, setView] = useState<'customer' | 'admin'>('customer');
  const [editing, setEditing] = useState<MenuItem | null | undefined>(undefined);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState(false);

  const notify = useCallback((message: string, error = false) => {
    setToast(message);
    setToastError(error);
    window.setTimeout(() => setToast(''), 2800);
  }, []);

  const commit = (nextMenu: MenuItem[], successMessage: string) => {
    if (!saveMenu(nextMenu)) {
      notify('Could not save changes. Browser storage may be full.', true);
      return false;
    }
    setMenu(nextMenu);
    notify(successMessage);
    return true;
  };

  const saveItem = (draft: MenuItemDraft) => {
    if (draft.image && !/^https?:\/\//i.test(draft.image)) {
      notify('Photo links must start with http:// or https://.', true);
      return;
    }
    const isEditing = Boolean(editing);
    const newId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const nextItem: MenuItem = { ...draft, id: editing?.id ?? `dish-${newId}` };
    const nextMenu = isEditing ? menu.map((item) => item.id === nextItem.id ? nextItem : item) : [...menu, nextItem];
    if (commit(nextMenu, isEditing ? 'Dish updated.' : 'Dish added to the menu.')) setEditing(undefined);
  };

  const addCategory = (name: string) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      notify('Enter a category name.', true);
      return;
    }
    if (categories.some((category) => category.toLocaleLowerCase() === normalizedName.toLocaleLowerCase())) {
      notify('That category already exists.', true);
      return;
    }
    const nextCategories = [...categories, normalizedName].sort((a, b) => a.localeCompare(b));
    if (!saveCategories(nextCategories)) {
      notify('Could not save the category. Browser storage may be full.', true);
      return;
    }
    setCategories(nextCategories);
    setCreatingCategory(false);
    notify('Category created. You can now assign dishes to it.');
  };

  const toggleAvailability = (id: string) => {
    const target = menu.find((item) => item.id === id);
    if (!target) return;
    const next = menu.map((item) => item.id === id ? { ...item, available: !item.available } : item);
    commit(next, `${target.name} marked ${target.available ? 'sold out' : 'available'}.`);
  };

  const deleteItem = (target: MenuItem) => {
    if (!window.confirm(`Remove ${target.name} from the menu?`)) return;
    commit(menu.filter((item) => item.id !== target.id), `${target.name} removed from the menu.`);
  };

  return <>
    {view === 'customer'
      ? <MenuPage menu={menu} onManage={() => setView('admin')} />
      : <AdminPage menu={menu} categories={categories} onBack={() => setView('customer')} onAdd={() => setEditing(null)} onAddCategory={() => setCreatingCategory(true)} onEdit={setEditing} onToggle={toggleAvailability} onDelete={deleteItem} />}
    {editing !== undefined && <MenuItemDialog item={editing} categories={categories} onClose={() => setEditing(undefined)} onSave={saveItem} />}
    {creatingCategory && <CreateCategoryDialog categories={categories} onClose={() => setCreatingCategory(false)} onSave={addCategory} />}
    <Toast message={toast} error={toastError} />
  </>;
}
