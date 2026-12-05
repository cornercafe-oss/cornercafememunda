import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, CircleHelp, Clock3, Edit2, Eye, Leaf, Plus, Search, SlidersHorizontal, Utensils, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import { formatMenuPrice } from '../lib/formatPrice';
import type { MenuItem } from '../types';

type Props = { menu: MenuItem[]; onBack: () => void; onAdd: () => void; onEdit: (item: MenuItem) => void; onToggle: (id: string) => void; onDelete: (item: MenuItem) => void };

export function AdminPage({ menu, onBack, onAdd, onEdit, onToggle, onDelete }: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All items');
  const categories = useMemo(() => [...new Set(menu.map((item) => item.category))], [menu]);
  const visible = menu.filter((item) => {
    const term = query.trim().toLocaleLowerCase();
    const matchesQuery = !term || `${item.name} ${item.category}`.toLocaleLowerCase().includes(term);
    return matchesQuery && (filter === 'All items' || (filter === 'Available' && item.available) || (filter === 'Sold out' && !item.available) || item.category === filter);
  });
  const available = menu.filter((item) => item.available).length;

  return (
    <div className="admin-shell" id="top">
      <aside className="admin-sidebar"><Brand /><div className="workspace-label">WORKSPACE</div><button className="sidebar-link active"><Utensils size={17} />Menu management<span className="sidebar-count">{menu.length}</span></button><button className="sidebar-link" onClick={onBack}><Eye size={17} />Customer preview</button><div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={17} /></div><b>Need a hand?</b><p>Your menu changes save in this browser.</p><button onClick={onBack}>Back to customer view <ArrowLeft size={14} /></button></div></aside>
      <main className="admin-main"><header className="admin-topbar"><div className="admin-breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><b>Menu management</b></div><div className="admin-top-actions"><span className="saved-indicator"><span />Saved locally</span><button className="button-secondary preview-button" onClick={onBack}><Eye size={15} />View customer menu</button><button className="mobile-back" onClick={onBack} aria-label="Return to customer menu"><ArrowLeft size={18} /></button></div></header>
        <div className="admin-content"><div className="admin-title-row"><div><div className="eyebrow">YOUR CAFE, YOUR MENU</div><h1>Menu management</h1><p>Keep your dishes up to date and ready to discover.</p></div><button className="button-primary add-dish-button" onClick={onAdd}><Plus size={17} />Add a dish</button></div>
          <div className="admin-stats"><article className="stat-card"><div className="stat-icon olive"><Utensils size={18} /></div><div><span>Total dishes</span><strong>{menu.length}</strong></div><span className="stat-note">Across {categories.length} {categories.length === 1 ? 'category' : 'categories'}</span></article><article className="stat-card"><div className="stat-icon green"><Check size={18} /></div><div><span>Available now</span><strong>{available}</strong></div><span className="stat-note">Visible to customers</span></article><article className="stat-card"><div className="stat-icon warm"><Clock3 size={18} /></div><div><span>Sold out</span><strong>{menu.length - available}</strong></div><span className="stat-note">Hidden from the menu</span></article></div>
          <section className="menu-manager"><div className="manager-heading"><div><h2>Your dishes</h2><p>Update what’s on the menu today.</p></div><span className="manager-updated"><span />Changes save automatically</span></div><div className="manager-toolbar"><label className="admin-search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" /></label><label className="filter-select"><SlidersHorizontal size={15} /><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter dishes"><option>All items</option><option>Available</option><option>Sold out</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={14} /></label><span className="results-count">{visible.length} {visible.length === 1 ? 'dish' : 'dishes'}</span></div>
            <div className="table-scroll"><table className="menu-table"><thead><tr><th scope="col">DISH</th><th scope="col">CATEGORY</th><th scope="col">PRICE</th><th scope="col">AVAILABILITY</th><th scope="col" aria-label="Actions" /></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><div className="table-dish"><img src={item.image} alt="" loading="lazy" /><div><strong>{item.name}</strong><span>{item.description || 'Freshly made to order.'}</span></div></div></td><td><span className="table-category">{item.category}</span></td><td><strong className={`table-price${item.price === 0 ? ' price-pending' : ''}`}>{formatMenuPrice(item.price, 'Set price')}</strong></td><td><button className={`availability-switch${item.available ? ' is-on' : ''}`} onClick={() => onToggle(item.id)} role="switch" aria-checked={item.available} aria-label={`${item.available ? 'Mark' : 'Make'} ${item.name} ${item.available ? 'sold out' : 'available'}`}><span className="switch-track"><span /></span><span>{item.available ? 'Available' : 'Sold out'}</span></button></td><td><div className="table-actions"><button className="row-action" onClick={() => onEdit(item)} aria-label={`Edit ${item.name}`}><Edit2 size={15} /></button><button className="row-action row-delete" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}><X size={17} /></button></div></td></tr>)}</tbody></table></div>
            {!visible.length && <div className="admin-empty"><span><Search size={20} /></span><h3>No dishes match that search</h3><p>Try another name or clear your filters.</p><button onClick={() => { setQuery(''); setFilter('All items'); }}>Clear search</button></div>}
            <div className="manager-footer"><span>Showing {visible.length} of {menu.length} menu items</span><span><Leaf size={14} />Vegetarian dishes marked on customer menu</span></div>
          </section><div className="admin-footnote"><CircleHelp size={16} /><span>Edits are saved in this browser only. Changes will not appear on other devices.</span><button onClick={onBack}>Preview menu <ArrowLeft size={14} /></button></div>
        </div>
      </main>
    </div>
  );
}
