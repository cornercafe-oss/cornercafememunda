import { useState } from 'react';
import { ArrowLeft, Check, CircleHelp, Edit2, Eye, FolderPlus, House, Leaf, Plus, Search, Utensils, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import { formatMenuPrice } from '../lib/formatPrice';
import type { MenuItem } from '../types';
import { usesSizePrices } from '../lib/menuPricing';

type Props = { menu: MenuItem[]; categories: string[]; onBack: () => void; onAdd: () => void; onAddCategory: () => void; onEdit: (item: MenuItem) => void; onToggle: (id: string) => void; onDelete: (item: MenuItem) => void };

export function AdminPage({ menu, categories, onBack, onAdd, onAddCategory, onEdit, onToggle, onDelete }: Props) {
  const [query, setQuery] = useState('');
  const visible = menu.filter((item) => {
    const term = query.trim().toLocaleLowerCase();
    const matchesQuery = !term || `${item.name} ${item.category}`.toLocaleLowerCase().includes(term);
    return matchesQuery;
  });
  const available = menu.filter((item) => item.available).length;

  return (
    <div className="admin-shell" id="top">
      <aside className="admin-sidebar"><Brand variant="admin" /><div className="workspace-label">WORKSPACE</div><button className="sidebar-link active"><Utensils size={17} />Menu management<span className="sidebar-count">{menu.length}</span></button><button className="sidebar-link" onClick={onBack}><House size={17} />Customer preview</button><div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={17} /></div><b>Need a hand?</b><p>Your menu changes save in this browser.</p><button onClick={onBack}>Back to customer view <ArrowLeft size={14} /></button></div></aside>
      <main className="admin-main"><header className="admin-topbar"><div className="admin-breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><b>Menu management</b></div><div className="admin-top-actions"><span className="saved-indicator"><span />Saved locally</span><button className="button-secondary preview-button" onClick={onBack}><Eye size={15} />View customer menu</button><button className="mobile-back" onClick={onBack} aria-label="Return to customer menu"><ArrowLeft size={18} /></button></div></header>
        <div className="admin-content"><div className="admin-title-row"><div><div className="eyebrow">YOUR CAFE, YOUR MENU</div><h1>Menu management</h1><p>Keep your dishes up to date and ready to discover.</p></div><div className="admin-title-actions"><button className="button-secondary add-category-button" onClick={onAddCategory} aria-label="Create a category" title="Create a category"><FolderPlus size={16} /><span>Add category</span></button><button className="button-primary add-dish-button" onClick={onAdd}><Plus size={17} />Add a dish</button></div></div>
          <div className="admin-stats"><article className="stat-card"><div className="stat-icon olive"><Utensils size={18} /></div><div><span>Total dishes</span><strong>{menu.length}</strong></div><span className="stat-note">Across {categories.length} {categories.length === 1 ? 'category' : 'categories'}</span></article><article className="stat-card"><div className="stat-icon green"><Check size={18} /></div><div><span>Available now</span><strong>{available}</strong></div><span className="stat-note">Visible to customers</span></article></div>
          <section className="menu-manager"><div className="manager-heading"><div><h2>Your dishes</h2><p>Update what’s on the menu today.</p></div><span className="manager-updated"><span />Changes save automatically</span></div><div className="manager-toolbar"><label className="admin-search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" /></label><span className="results-count">{visible.length} {visible.length === 1 ? 'dish' : 'dishes'}</span></div>
            <div className="table-scroll"><table className="menu-table"><thead><tr><th scope="col">DISH</th><th scope="col">CATEGORY</th><th scope="col">PRICE</th><th scope="col">AVAILABILITY</th><th scope="col" aria-label="Actions" /></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><div className="table-dish"><img src={item.image} alt="" loading="lazy" /><div><strong>{item.name}</strong><span>{item.description || 'Freshly made to order.'}</span></div></div></td><td><span className="table-category">{item.category}</span></td><td>{usesSizePrices(item.category) && item.sizePrices ? <div className="table-size-prices" aria-label="Full, half and quarter prices"><span>F <b>{formatMenuPrice(item.sizePrices.full)}</b></span><span>H <b>{formatMenuPrice(item.sizePrices.half)}</b></span><span>Q <b>{formatMenuPrice(item.sizePrices.quarter)}</b></span></div> : <strong className={`table-price${item.price === 0 ? ' price-pending' : ''}`}>{formatMenuPrice(item.price, 'Set price')}</strong>}</td><td><button className={`availability-switch${item.available ? ' is-on' : ''}`} onClick={() => onToggle(item.id)} role="switch" aria-checked={item.available} aria-label={`${item.available ? 'Mark' : 'Make'} ${item.name} ${item.available ? 'sold out' : 'available'}`}><span className="switch-track"><span /></span><span>{item.available ? 'Available' : 'Sold out'}</span></button></td><td><div className="table-actions"><button className="row-action" onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}><Edit2 size={15} /></button><button className="row-action row-delete" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}><X size={17} /></button></div></td></tr>)}</tbody></table></div>
            {!visible.length && <div className="admin-empty"><span><Search size={20} /></span><h3>No dishes match that search</h3><p>Try another dish name or clear your search.</p><button onClick={() => setQuery('')}>Clear search</button></div>}
            <div className="manager-footer"><span>Showing {visible.length} of {menu.length} menu items</span><span><Leaf size={14} />Vegetarian dishes marked on customer menu</span></div>
          </section><div className="admin-footnote"><CircleHelp size={16} /><span>Edits are saved in this browser only. Changes will not appear on other devices.</span><button onClick={onBack}>Preview menu <ArrowLeft size={14} /></button></div>
        </div>
      </main>
    </div>
  );
}
