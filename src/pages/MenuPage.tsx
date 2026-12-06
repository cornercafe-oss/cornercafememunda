import { useMemo, useState } from 'react';
import { ArrowRight, Coffee, Leaf, PhoneCall, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react';
import { Brand } from '../components/Brand';
import { formatMenuPrice } from '../lib/formatPrice';
import type { MenuItem } from '../types';
import { usesSizePrices } from '../lib/menuPricing';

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

      <header className="site-header">
        <div className="header-food-strip" aria-hidden="true">
          <img src="./menu-items/normal-al-faham.webp" alt="" />
          <img src="./menu-items/plate-shawarma.webp" alt="" />
          <img src="./menu-items/chicken-kadai.webp" alt="" />
          <img src="./menu-items/porotta.webp" alt="" />
        </div>
        <div className="site-header-inner wrap"><Brand /><nav className="site-nav" aria-label="Main navigation"><a href="#menu">Our menu</a><a href="#story">Our story</a></nav></div>
      </header>
      <main>
        <section className="hero-section wrap">
          <div className="hero-copy">
            <div className="hero-service-highlights" aria-label="Cafe services"><a href="tel:+919061216864" aria-label="Call the cafe about party orders at 9061216864"><PhoneCall size={14} aria-hidden="true" />We take party orders</a><a href="tel:+919061216864" aria-label="Call the cafe about home delivery at 9061216864"><PhoneCall size={14} aria-hidden="true" />Home delivery available</a></div>
            <div className="hero-cta-stack">
              <a className="hero-call-button" href="tel:+919061216864"><PhoneCall size={17} aria-hidden="true" /><span>Call Now</span><strong>9061216864</strong></a>
              <a className="hero-call-button hero-menu-button" href="#menu"><UtensilsCrossed size={17} aria-hidden="true" /><span>Click to see our menu</span></a>
            </div>
            <div className="hero-contact-grid hero-contact-payment" aria-label="Cafe payment details">
              <div className="gpay-contact"><span className="gpay-mark" aria-hidden="true"><span>G</span></span><span className="gpay-contact-copy"><span>GPay</span><strong>9061216864</strong></span></div>
            </div>
          </div>
          <div className="hero-visual"><img src="./images/corner-cafe-hero-food.webp" alt="Al Faham with porotta and mayonnaise, alongside shawarma and masala shawaya" /><div className="hero-stamp"><span>MADE WITH</span><strong>♥</strong><span>CARE, ALWAYS</span></div></div>
        </section>
        <section className="menu-section" id="menu"><div className="wrap">
          <div className="section-heading"><div><div className="eyebrow">FRESH FROM OUR KITCHEN</div><h2>What sounds good <span className="green-dot">today?</span></h2><p>Take a look around. Your next favourite might be right here.</p></div><div className="menu-count"><span className="count-icon"><UtensilsCrossed size={17} /></span><span><b>{available.length} fresh favourites</b><small>Made to order, just for you</small></span></div></div>
          <div className="menu-controls"><div className="category-list" role="group" aria-label="Filter by category">{categories.map((name) => <button key={name} className={`category-pill${category === name ? ' active' : ''}`} onClick={() => setCategory(name)} aria-pressed={category === name}>{name}</button>)}</div><label className="search-field" id="menu-search"><Search size={17} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes" aria-label="Search dishes by name, category or description" autoComplete="off" />{query && <button className="search-clear" type="button" onClick={() => setQuery('')} aria-label="Clear dish search"><X size={15} /></button>}</label></div>
          {visible.length ? (
            <div className="menu-grid">
              {visible.map((item) => (
                <article className="dish-card" key={item.id}>
                  <div className="dish-photo">
                    <img className="dish-photo-main" src={item.image} alt={item.name} loading="lazy" onError={(event) => { event.currentTarget.src = fallbackDishImage; }} />
                    <span className="diet-badge" title={item.vegetarian ? 'Vegetarian' : 'Non-vegetarian'}>{item.vegetarian ? <Leaf size={13} /> : <span className="nonveg-dot" />}{item.vegetarian ? 'VEG' : 'NON-VEG'}</span>
                  </div>
                  <div className="dish-info"><span className="dish-category">{item.category}</span><h3>{item.name}</h3><p>{item.description || 'Freshly made to order.'}</p><div className="dish-bottom">{usesSizePrices(item.category) && item.sizePrices ? <div className="size-price-list" aria-label="Prices by serving size">{([['Full (F)', item.sizePrices.full], ['Half (H)', item.sizePrices.half], ['Quarter (Q)', item.sizePrices.quarter]] as const).map(([label, price]) => <span className="size-price-tag" key={label}><small>{label}</small><strong>{formatMenuPrice(price)}</strong></span>)}</div> : <strong className={`dish-price${item.price === 0 ? ' price-pending' : ''}`}>{formatMenuPrice(item.price)}</strong>}</div></div>
                </article>
              ))}
            </div>
          ) : <div className="empty-menu"><span><Search size={21} /></span><h3>No dishes found</h3><p>Try another search or pick a different category.</p><button onClick={() => { setQuery(''); setCategory('All dishes'); }}>Clear filters <ArrowRight size={15} /></button></div>}
        </div></section>
        <section className="story-section wrap" id="story"><div className="story-mark"><span><Coffee size={18} strokeWidth={1.8} aria-hidden="true" /></span></div><div className="story-copy"><div className="eyebrow">A GOOD MEAL STARTS HERE</div><h2>Made with care.<br /><em>Shared with joy.</em></h2><p>At Corner Cafe, the best moments often happen around a table. We keep things simple: good ingredients, recipes worth coming back to, and food made fresh when you order.</p><a href="#menu">See what’s cooking <ArrowRight size={16} /></a></div><div className="story-photo"><img src="./images/corner-cafe-storefront-provided.webp" alt="Corner Cafe storefront at night with illuminated signage" loading="lazy" /></div></section>
      </main>
      <footer className="site-footer"><div className="wrap footer-inner"><span>Good food. Good mood. © {new Date().getFullYear()} Corner Cafe.</span><div className="footer-actions"><button className="button-manage footer-manage" onClick={onManage}><SlidersHorizontal size={14} />Manage menu</button><a href="#top">Back to top ↑</a></div></div></footer>
    </div>
  );
}
