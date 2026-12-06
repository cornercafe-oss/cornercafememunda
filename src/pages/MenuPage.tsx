import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  Coffee,
  PhoneCall,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { GooglePayMark } from '../components/GooglePayMark';
import { formatMenuPrice } from '../lib/formatPrice';
import { usesSizePrices } from '../lib/menuPricing';
import { resolveOptimizedMenuImageUrl } from '../lib/security';
import type { HeroSlide, MenuCategory, MenuItem } from '../types';

type Props = {
  menu: MenuItem[];
  categories: MenuCategory[];
  heroSlides: HeroSlide[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onManage: () => void;
  onOpenPayment: () => void;
};

const FALLBACK_HERO_SLIDE = {
  id: 'default-storefront',
  src: './images/corner-cafe-storefront-hero.webp',
  alt: 'Corner Cafe storefront illuminated at night',
};

export function MenuPage({
  menu,
  categories,
  heroSlides,
  loading,
  error,
  onRetry,
  onManage,
  onOpenPayment,
}: Props) {
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroInteractionTick, setHeroInteractionTick] = useState(0);
  const [heroInteracting, setHeroInteracting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All dishes');
  const [query, setQuery] = useState('');
  const [fallbackDirectImages, setFallbackDirectImages] = useState<Record<string, boolean>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const heroTrackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
  }>({ active: false, pointerId: null, startX: 0, startScrollLeft: 0 });

  const activeHeroSlides = useMemo(() => {
    const active = heroSlides.filter((slide) => slide.isActive && slide.imageUrl);
    if (!active.length) {
      return [FALLBACK_HERO_SLIDE];
    }
    return active.map((slide) => {
      const useDirect = Boolean(fallbackDirectImages[`hero:${slide.id}`]);
      return {
        id: slide.id,
        src: resolveOptimizedMenuImageUrl(slide.imageUrl, slide.imageKey, useDirect),
        alt: slide.title,
        isProxy: !useDirect,
      };
    });
  }, [heroSlides, fallbackDirectImages]);

  const activeSlideIndex = heroSlide % activeHeroSlides.length;
  const activeSlideRef = useRef(activeSlideIndex);
  activeSlideRef.current = activeSlideIndex;

  const scrollToHeroSlide = useCallback(
    (index: number, fromUser = false) => {
      const count = activeHeroSlides.length;
      if (count === 0) return;
      const targetIndex = ((index % count) + count) % count;
      setHeroSlide(targetIndex);
      if (fromUser) {
        setHeroInteractionTick((tick) => tick + 1);
      }
      const track = heroTrackRef.current;
      if (!track) return;
      track.scrollTo({
        left: targetIndex * track.clientWidth,
        behavior: 'smooth',
      });
    },
    [activeHeroSlides.length],
  );

  useEffect(() => {
    if (activeHeroSlides.length <= 1 || heroInteracting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        scrollToHeroSlide((activeSlideRef.current + 1) % activeHeroSlides.length);
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [activeHeroSlides.length, heroInteracting, heroInteractionTick, scrollToHeroSlide]);

  const handleCarouselScroll = () => {
    const track = heroTrackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const nearest = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.max(0, Math.min(activeHeroSlides.length - 1, nearest));
    if (clamped !== activeSlideRef.current) {
      setHeroSlide(clamped);
    }
  };

  const handleCarouselPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || activeHeroSlides.length <= 1) return;
    const track = heroTrackRef.current;
    if (!track) return;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
    };
    track.setPointerCapture(event.pointerId);
    track.classList.add('is-dragging');
    setHeroInteracting(true);
  };

  const handleCarouselPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const track = heroTrackRef.current;
    if (!track) return;
    track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
  };

  const finishCarouselDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const track = heroTrackRef.current;
    dragStateRef.current = { active: false, pointerId: null, startX: 0, startScrollLeft: 0 };
    if (track) {
      if (drag.pointerId !== null && track.hasPointerCapture(drag.pointerId)) {
        track.releasePointerCapture(drag.pointerId);
      }
      track.classList.remove('is-dragging');
      const width = track.clientWidth;
      if (width > 0) {
        const deltaX = event.clientX - drag.startX;
        const threshold = Math.min(60, width * 0.14);
        let nextIndex = Math.round(track.scrollLeft / width);
        if (Math.abs(deltaX) > threshold && nextIndex === activeSlideRef.current) {
          nextIndex = deltaX < 0 ? activeSlideRef.current + 1 : activeSlideRef.current - 1;
        }
        const clamped = Math.max(0, Math.min(activeHeroSlides.length - 1, nextIndex));
        scrollToHeroSlide(clamped, true);
      }
    }
    setHeroInteracting(false);
  };

  const handleCarouselKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (activeHeroSlides.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToHeroSlide(activeSlideRef.current + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollToHeroSlide(activeSlideRef.current - 1, true);
    }
  };

  const activeItems = useMemo(() => menu.filter((item) => item.isActive), [menu]);

  const categoryTabs = useMemo(() => {
    const orderedActiveNames = categories
      .filter((cat) => cat.isActive && activeItems.some((item) => item.categoryId === cat.id))
      .map((cat) => cat.name);
    return ['All dishes', ...orderedActiveNames];
  }, [categories, activeItems]);

  const effectiveCategory = categoryTabs.includes(selectedCategory)
    ? selectedCategory
    : 'All dishes';

  const visible = useMemo(
    () =>
      activeItems.filter((item) => {
        const matchesCategory =
          effectiveCategory === 'All dishes' || item.category === effectiveCategory;
        const term = query.trim().toLocaleLowerCase();
        const matchesSearch =
          !term ||
          `${item.name} ${item.category} ${item.description}`.toLocaleLowerCase().includes(term);
        return matchesCategory && matchesSearch;
      }),
    [activeItems, effectiveCategory, query],
  );

  const availableCount = activeItems.filter((item) => item.available).length;

  return (
    <div className="customer-page" id="top">
      <header className="site-header">
        <div className="header-food-strip" aria-hidden="true">
          <img src="./menu-items/normal-al-faham.webp" alt="" />
          <img src="./menu-items/plate-shawarma.webp" alt="" />
          <img src="./menu-items/chicken-kadai.webp" alt="" />
          <img src="./menu-items/porotta.webp" alt="" />
        </div>
        <div className="site-header-inner wrap">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <a href="#menu">Our menu</a>
            <a href="#story">Our story</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero-section wrap">
          <div className="hero-copy">
            <div className="hero-service-highlights" aria-label="Cafe services">
              <a
                href="tel:+919061216864"
                aria-label="Call the cafe about bulk and party orders at 9061216864"
              >
                <span className="bulk-service-symbol" aria-hidden="true">
                  <Boxes size={14} />
                </span>
                We take bulk &amp; party orders
              </a>
              <a
                href="tel:+919061216864"
                aria-label="Call the cafe about home delivery at 9061216864"
              >
                <img
                  className="delivery-service-symbol"
                  src="./images/corner-cafe-delivery-symbol.webp"
                  alt=""
                  aria-hidden="true"
                />
                Home delivery available
              </a>
            </div>
            <div className="hero-cta-stack">
              <a className="hero-call-button" href="tel:+919061216864">
                <PhoneCall size={17} aria-hidden="true" />
                <span>Call Now</span>
                <strong>9061216864</strong>
              </a>
              <a className="hero-call-button" href="tel:+919061211964">
                <PhoneCall size={17} aria-hidden="true" />
                <span>Call Now</span>
                <strong>9061211964</strong>
              </a>
            </div>
          </div>
          <div className="hero-visual">
            <div
              className="hero-carousel"
              role="region"
              aria-roledescription="carousel"
              aria-label="Corner Cafe highlights"
              tabIndex={activeHeroSlides.length > 1 ? 0 : undefined}
              onKeyDown={handleCarouselKeyDown}
              onMouseEnter={() => setHeroInteracting(true)}
              onMouseLeave={() => {
                if (!dragStateRef.current.active) setHeroInteracting(false);
              }}
            >
              <div
                ref={heroTrackRef}
                className="hero-carousel-track"
                onScroll={handleCarouselScroll}
                onTouchStart={() => setHeroInteracting(true)}
                onTouchEnd={() => {
                  setHeroInteractionTick((tick) => tick + 1);
                  setHeroInteracting(false);
                }}
                onTouchCancel={() => setHeroInteracting(false)}
                onPointerDown={handleCarouselPointerDown}
                onPointerMove={handleCarouselPointerMove}
                onPointerUp={finishCarouselDrag}
                onPointerCancel={finishCarouselDrag}
              >
                {activeHeroSlides.map((slide, index) => (
                  <img
                    key={slide.id}
                    className={`hero-storefront-photo hero-carousel-slide${activeSlideIndex === index ? ' is-active' : ''}`}
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    decoding="async"
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    onError={() => {
                      if ('isProxy' in slide && slide.isProxy) {
                        setFallbackDirectImages((prev) => ({
                          ...prev,
                          [`hero:${slide.id}`]: true,
                        }));
                      }
                    }}
                  />
                ))}
              </div>
              {activeHeroSlides.length > 1 && (
                <div
                  className="hero-carousel-dots"
                  role="tablist"
                  aria-label="Choose highlight photo"
                >
                  {activeHeroSlides.map((slide, index) => (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={activeSlideIndex === index}
                      aria-label={`Show photo ${index + 1} of ${activeHeroSlides.length}`}
                      className={`hero-carousel-dot${activeSlideIndex === index ? ' is-active' : ''}`}
                      onClick={() => scrollToHeroSlide(index, true)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <h2>Explore our Delicious Dishes</h2>
              </div>
              <div className="menu-count">
                <span className="count-icon">
                  <UtensilsCrossed size={17} />
                </span>
                <span>
                  <b>{loading ? 'Loading menu…' : `${availableCount} fresh favourites`}</b>
                  <small>Made to order, just for you</small>
                </span>
              </div>
            </div>

            <div className="menu-controls">
              <div className="category-list" role="group" aria-label="Filter by category">
                {categoryTabs.map((name) => (
                  <button
                    key={name}
                    className={`category-pill${effectiveCategory === name ? ' active' : ''}`}
                    onClick={() => setSelectedCategory(name)}
                    aria-pressed={effectiveCategory === name}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <label className="search-field" id="menu-search">
                <Search size={17} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search dishes"
                  aria-label="Search dishes by name, category or description"
                  autoComplete="off"
                />
                {query && (
                  <button
                    className="search-clear"
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear dish search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>
            </div>

            {loading ? (
              <div className="menu-grid" aria-busy="true" aria-label="Loading dishes">
                {Array.from({ length: 6 }, (_, index) => (
                  <div className="dish-card dish-skeleton" key={index}>
                    <div className="dish-photo skeleton-box" />
                    <div className="dish-info">
                      <div className="skeleton-line short" />
                      <div className="skeleton-line title" />
                      <div className="skeleton-line" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="empty-menu menu-error-state" role="alert">
                <span>
                  <AlertCircle size={21} />
                </span>
                <h3>Could not load the menu</h3>
                <p>{error}</p>
                <button type="button" onClick={onRetry}>
                  <RefreshCw size={15} /> Retry
                </button>
              </div>
            ) : visible.length ? (
              <div className="menu-grid">
                {visible.map((item, index) => {
                  const useDirectFallback = Boolean(fallbackDirectImages[item.id]);
                  const safeImageUrl = resolveOptimizedMenuImageUrl(
                    item.imageUrl,
                    item.imageKey,
                    useDirectFallback,
                  );
                  const hasValidImage = Boolean(safeImageUrl) && !brokenImages[item.id];
                  return (
                    <article
                      className={`dish-card${!item.available ? ' is-sold-out' : ''}`}
                      key={item.id}
                    >
                      <div className="dish-photo">
                        {hasValidImage ? (
                          <img
                            className="dish-photo-main"
                            src={safeImageUrl}
                            alt={item.name}
                            loading={index < 6 ? 'eager' : 'lazy'}
                            decoding="async"
                            fetchPriority={index < 6 ? 'high' : 'auto'}
                            onError={() => {
                              if (
                                !useDirectFallback &&
                                safeImageUrl.startsWith('/api/menu-image')
                              ) {
                                setFallbackDirectImages((prev) => ({ ...prev, [item.id]: true }));
                              } else {
                                setBrokenImages((prev) => ({ ...prev, [item.id]: true }));
                              }
                            }}
                          />
                        ) : (
                          <div className="dish-photo-placeholder" aria-hidden="true">
                            <UtensilsCrossed size={24} />
                          </div>
                        )}
                        {!item.available && (
                          <span className="sold-out-badge" aria-label="Sold out">
                            — Sold Out —
                          </span>
                        )}
                      </div>
                      <div className="dish-info">
                        <span className="dish-category">{item.category}</span>
                        <h3>{item.name}</h3>
                        <p>{item.description || 'Freshly made to order.'}</p>
                        <div className="dish-bottom">
                          {usesSizePrices(item.category) && item.sizePrices ? (
                            <div className="size-price-list" aria-label="Prices by serving size">
                              {(
                                [
                                  ['Full (F)', item.sizePrices.full],
                                  ['Half (H)', item.sizePrices.half],
                                  ['Quarter (Q)', item.sizePrices.quarter],
                                ] as const
                              ).map(([label, price]) => (
                                <span className="size-price-tag" key={label}>
                                  <small>{label}</small>
                                  <strong>{formatMenuPrice(price)}</strong>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <strong
                              className={`dish-price${item.price === 0 ? ' price-pending' : ''}`}
                            >
                              {formatMenuPrice(item.price)}
                            </strong>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-menu">
                <span>
                  <Search size={21} />
                </span>
                <h3>No dishes found</h3>
                <p>Try another search or pick a different category.</p>
                <button
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('All dishes');
                  }}
                >
                  Clear filters <ArrowRight size={15} />
                </button>
              </div>
            )}

            <div className="menu-payment-area">
              <div
                className="hero-contact-grid hero-contact-payment"
                aria-label="Cafe payment details"
              >
                <button
                  type="button"
                  className="gpay-contact"
                  onClick={onOpenPayment}
                  aria-label="Pay Abdul Nazir with Google Pay or UPI"
                  title="Pay with Google Pay or UPI"
                >
                  <span className="gpay-mark" aria-hidden="true">
                    <GooglePayMark />
                  </span>
                  <span className="gpay-contact-copy">
                    <span>Pay with</span>
                    <strong>9061216864</strong>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="story-section wrap" id="story">
          <div className="story-mark">
            <span>
              <Coffee size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <div className="story-copy">
            <div className="eyebrow">A GOOD MEAL STARTS HERE</div>
            <h2>
              Made with care.
              <br />
              <em>Shared with joy.</em>
            </h2>
            <p>
              At Corner Cafe, the best moments often happen around a table. We keep things simple:
              good ingredients, recipes worth coming back to, and food made fresh when you order.
            </p>
            <a href="#menu">
              See what’s cooking <ArrowRight size={16} />
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <span>Good food. Good mood. © {new Date().getFullYear()} Corner Cafe.</span>
          <div className="footer-actions">
            <button className="button-manage footer-manage" onClick={onManage}>
              <SlidersHorizontal size={14} />
              Manage menu
            </button>
            <a href="#top">Back to top ↑</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
