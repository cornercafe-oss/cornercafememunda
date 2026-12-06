import { useCallback, useMemo, useState } from 'react';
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
import { HeroCarousel, type HeroCarouselSlide } from '../components/HeroCarousel';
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

const FALLBACK_HERO_SLIDE: HeroCarouselSlide = {
  id: 'default-storefront',
  src: './images/corner-cafe-storefront-hero.webp',
  alt: 'Corner Cafe storefront illuminated at night',
};

const DRINK_CATEGORY_PATTERN = /^(juices?|hot\s*drinks?|drinks?|beverages?)$/i;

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
  const [selectedCategory, setSelectedCategory] = useState('All dishes');
  const [query, setQuery] = useState('');
  const [fallbackDirectImages, setFallbackDirectImages] = useState<Record<string, boolean>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [activeStoryDishName, setActiveStoryDishName] = useState('');

  const activeHeroSlides = useMemo<HeroCarouselSlide[]>(() => {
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

  const activeItems = useMemo(() => menu.filter((item) => item.isActive), [menu]);

  const storyLineSlides = useMemo<HeroCarouselSlide[]>(() => {
    const withPhotos = activeItems.filter((item) => item.imageUrl && !brokenImages[item.id]);
    const foodOnly = withPhotos.filter(
      (item) => !DRINK_CATEGORY_PATTERN.test(item.category.trim()),
    );
    const source = foodOnly.length > 0 ? foodOnly : withPhotos;
    return source.map((item) => {
      const useDirect = Boolean(fallbackDirectImages[item.id]);
      return {
        id: item.id,
        src: resolveOptimizedMenuImageUrl(item.imageUrl, item.imageKey, useDirect),
        alt: item.name,
        isProxy: !useDirect,
      };
    });
  }, [activeItems, brokenImages, fallbackDirectImages]);

  const handleHeroSlideError = useCallback((slide: HeroCarouselSlide) => {
    if (slide.isProxy) {
      setFallbackDirectImages((prev) => ({
        ...prev,
        [`hero:${slide.id}`]: true,
      }));
    }
  }, []);

  const handleStorySlideError = useCallback((slide: HeroCarouselSlide) => {
    if (slide.isProxy) {
      setFallbackDirectImages((prev) => ({
        ...prev,
        [slide.id]: true,
      }));
    } else {
      setBrokenImages((prev) => ({
        ...prev,
        [slide.id]: true,
      }));
    }
  }, []);

  const handleStorySlideChange = useCallback((slide: HeroCarouselSlide) => {
    setActiveStoryDishName(slide.alt);
  }, []);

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
            <HeroCarousel
              slides={activeHeroSlides}
              ariaLabel="Corner Cafe highlights"
              eagerFirst
              onSlideError={handleHeroSlideError}
            />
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

        {storyLineSlides.length > 0 && (
          <section
            className="story-line-section wrap"
            id="story-line"
            aria-labelledby="story-line-heading"
          >
            <div className="story-line-copy">
              <div className="eyebrow">FRESH FROM OUR KITCHEN</div>
              <h2 id="story-line-heading">Story Line</h2>
              <p>
                Swipe through our signature dishes cooked fresh every day—from smoky Al Faham and
                shawarma to crisp evening snacks.
              </p>
              {activeStoryDishName && (
                <span className="story-line-pill">{activeStoryDishName}</span>
              )}
            </div>
            <div className="hero-visual story-line-visual">
              <HeroCarousel
                slides={storyLineSlides}
                ariaLabel="Story Line food items"
                onSlideError={handleStorySlideError}
                onActiveSlideChange={handleStorySlideChange}
              />
            </div>
          </section>
        )}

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
