import { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, Clock3, Leaf, Search, SlidersHorizontal, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import storefrontImage from '../assets/corner-cafe-storefront-premium.webp?inline';
import { formatMenuPrice } from '../lib/formatPrice';
import type { MenuItem } from '../types';

type Props = { menu: MenuItem[]; onManage: () => void };
const fallbackDishImage = 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80';

export function MenuPage({ menu, onManage }: Props) {
  const [category, setCategory] = useState('All dishes');
  const [query, setQuery] = useState('');
  const available = menu.filter((item) => item.available);
  const categories = ['All dishes', ...new Set(available.map((item) => item.category))];
  const visible = useMemo(() => available.filter((item) => {
    const matchesCategory = category === 'All dishes' || item.category === category;
    const term = query.trim().toLocaleLowerCase();
    const matchesSearch = !term || `${item.name} ${item.category} ${item.description}`.toLocaleLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }), [available, category, query]);

  return (
    <div className="customer-page" id="top">
      <div className="notice-bar"><Sparkles size={14} />Made fresh, served with love <span className="notice-divider" /><Clock3 size={14} />Open today <b>11 am – 11 pm</b></div>
      <header className="site-header wrap"><Brand /><nav className="site-nav" aria-label="Main navigation"><a href="#menu">Our menu</a><a href="#story">Our story</a></nav><button className="button-manage" onClick={onManage}><SlidersHorizontal size={16} />Manage menu</button></header>
      <main>
        <section className="hero-section wrap">
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" />A LITTLE CORNER OF COMFORT</div><h1>Good food.<br /><em>Good mood.</em></h1><p>Familiar favourites, a little extra care, and something delicious for whatever kind of day you’re having.</p><a className="hero-link" href="#menu">Find your favourite <ArrowDown size={16} /></a><div className="hero-proof"><span className="proof-icon"><UtensilsCrossed size={17} /></span><span><b>Cooked fresh, every time</b><small>Made with care in our kitchen</small></span></div></div>
          <div className="hero-visual"><img src="./images/corner-cafe-hero-food.webp" alt="Al Faham with porotta and mayonnaise, alongside shawarma and masala shawaya" /><div className="hero-stamp"><span>MADE WITH</span><strong>♥</strong><span>CARE, ALWAYS</span></div><div className="hero-caption"><span className="caption-sparkle">✳</span><div><b>A little something delicious</b><small>Come hungry. Leave happy.</small></div></div></div>
          <span className="hero-decoration" aria-hidden="true">✳</span>
        </section>
        <section className="menu-section" id="menu"><div className="wrap">
          <div className="section-heading"><div><div className="eyebrow">FRESH FROM OUR KITCHEN</div><h2>What sounds good <span className="green-dot">today?</span></h2><p>Take a look around. Your next favourite might be right here.</p></div><div className="menu-count"><span className="count-icon"><UtensilsCrossed size={17} /></span><span><b>{available.length} fresh favourites</b><small>Made to order, just for you</small></span></div></div>
          <div className="menu-controls"><div className="category-list" role="group" aria-label="Filter by category">{categories.map((name) => <button key={name} className={`category-pill${category === name ? ' active' : ''}`} onClick={() => setCategory(name)} aria-pressed={category === name}>{name}</button>)}</div><label className="search-field" id="menu-search"><Search size={17} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" aria-label="Search dishes by name, category or description" autoComplete="off" />{query && <button className="search-clear" type="button" onClick={() => setQuery('')} aria-label="Clear dish search"><X size={15} /></button>}</label></div>
          {visible.length ? (
            <div className="menu-grid">
              {visible.map((item) => (
                <article className="dish-card" key={item.id}>
                  <div className="dish-photo">
                    <img className="dish-photo-backdrop" src={item.image} alt="" aria-hidden="true" loading="lazy" onError={(event) => { event.currentTarget.src = fallbackDishImage; }} />
                    <img className="dish-photo-main" src={item.image} alt={item.name} loading="lazy" onError={(event) => { event.currentTarget.src = fallbackDishImage; }} />
                    <span className="diet-badge" title={item.vegetarian ? 'Vegetarian' : 'Non-vegetarian'}>{item.vegetarian ? <Leaf size={13} /> : <span className="nonveg-dot" />}{item.vegetarian ? 'VEG' : 'NON-VEG'}</span>
                  </div>
                  <div className="dish-info"><span className="dish-category">{item.category}</span><h3>{item.name}</h3><p>{item.description || 'Freshly made to order.'}</p><div className="dish-bottom"><strong className={`dish-price${item.price === 0 ? ' price-pending' : ''}`}>{formatMenuPrice(item.price)}</strong><span className="made-fresh"><span />Made fresh</span></div></div>
                </article>
              ))}
            </div>
          ) : <div className="empty-menu"><span><Search size={21} /></span><h3>No dishes found</h3><p>Try another search or pick a different category.</p><button onClick={() => { setQuery(''); setCategory('All dishes'); }}>Clear filters <ArrowRight size={15} /></button></div>}
        </div></section>
        <section className="story-section wrap" id="story"><div className="story-mark"><span>✳</span></div><div className="story-copy"><div className="eyebrow">A GOOD MEAL STARTS HERE</div><h2>Made with care.<br /><em>Shared with joy.</em></h2><p>At Corner Cafe, the best moments often happen around a table. We keep things simple: good ingredients, recipes worth coming back to, and food made fresh when you order.</p><a href="#menu">See what’s cooking <ArrowRight size={16} /></a></div><div className="story-photo"><img src={storefrontImage} alt="The Corner Cafe storefront, warmly lit in the evening" loading="lazy" /></div></section>
      </main>
      <footer className="site-footer"><div className="wrap footer-inner"><Brand compact /><span>Good food. Good mood. © {new Date().getFullYear()} Corner Cafe.</span><a href="#top">Back to top ↑</a></div></footer>
    </div>
  );
}
