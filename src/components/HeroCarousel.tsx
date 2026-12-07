import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

export type HeroCarouselSlide = {
  id: string;
  src: string;
  alt: string;
  isProxy?: boolean;
};

type Props = {
  slides: HeroCarouselSlide[];
  ariaLabel: string;
  intervalMs?: number;
  eagerFirst?: boolean;
  onSlideError?: (slide: HeroCarouselSlide) => void;
  onActiveSlideChange?: (slide: HeroCarouselSlide, index: number) => void;
};

const MAX_INLINE_DOTS = 9;
const WINDOWED_DOT_COUNT = 7;

export const HeroCarousel = memo(function HeroCarousel({
  slides,
  ariaLabel,
  intervalMs = 3000,
  eagerFirst = false,
  onSlideError,
  onActiveSlideChange,
}: Props) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [interactionTick, setInteractionTick] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
  }>({ active: false, pointerId: null, startX: 0, startScrollLeft: 0 });

  const activeSlideIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeSlideRef = useRef(activeSlideIndex);
  activeSlideRef.current = activeSlideIndex;

  useEffect(() => {
    const active = slides[activeSlideIndex];
    if (active && onActiveSlideChange) {
      onActiveSlideChange(active, activeSlideIndex);
    }
  }, [activeSlideIndex, slides, onActiveSlideChange]);

  const scrollToSlide = useCallback(
    (index: number, fromUser = false) => {
      const count = slides.length;
      if (count === 0) return;
      const targetIndex = ((index % count) + count) % count;
      setSlideIndex(targetIndex);
      if (fromUser) {
        setInteractionTick((tick) => tick + 1);
      }
      const track = trackRef.current;
      if (!track) return;
      track.scrollTo({
        left: targetIndex * track.clientWidth,
        behavior: 'smooth',
      });
    },
    [slides.length],
  );

  useEffect(() => {
    if (slides.length <= 1 || interacting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        scrollToSlide((activeSlideRef.current + 1) % slides.length);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [slides.length, interacting, interactionTick, intervalMs, scrollToSlide]);

  const handleScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      const nearest = Math.round(track.scrollLeft / track.clientWidth);
      const clamped = Math.max(0, Math.min(slides.length - 1, nearest));
      if (clamped !== activeSlideRef.current) {
        setSlideIndex(clamped);
      }
    });
  };

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || slides.length <= 1) return;
    const track = trackRef.current;
    if (!track) return;
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
    };
    track.setPointerCapture(event.pointerId);
    track.classList.add('is-dragging');
    setInteracting(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const track = trackRef.current;
    if (!track) return;
    track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const track = trackRef.current;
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
        const clamped = Math.max(0, Math.min(slides.length - 1, nextIndex));
        scrollToSlide(clamped, true);
      }
    }
    setInteracting(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (slides.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollToSlide(activeSlideRef.current + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollToSlide(activeSlideRef.current - 1, true);
    }
  };

  const dotIndices = useMemo(() => {
    if (slides.length <= MAX_INLINE_DOTS) {
      return slides.map((_, idx) => idx);
    }
    const half = Math.floor(WINDOWED_DOT_COUNT / 2);
    const maxStart = slides.length - WINDOWED_DOT_COUNT;
    const start = Math.max(0, Math.min(maxStart, activeSlideIndex - half));
    return Array.from({ length: WINDOWED_DOT_COUNT }, (_, offset) => start + offset);
  }, [slides, activeSlideIndex]);

  return (
    <div
      className="hero-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={slides.length > 1 ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => {
        if (!dragStateRef.current.active) setInteracting(false);
      }}
    >
      <div
        ref={trackRef}
        className={`hero-carousel-track${slides.length <= 1 ? ' is-single' : ''}`}
        onScroll={handleScroll}
        onTouchStart={() => setInteracting(true)}
        onTouchEnd={() => {
          setInteractionTick((tick) => tick + 1);
          setInteracting(false);
        }}
        onTouchCancel={() => setInteracting(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {slides.map((slide, index) => (
          <img
            key={slide.id}
            className={`hero-storefront-photo hero-carousel-slide${activeSlideIndex === index ? ' is-active' : ''}`}
            src={slide.src}
            alt={slide.alt}
            draggable={false}
            loading={!eagerFirst && index > 1 ? 'lazy' : undefined}
            decoding="async"
            fetchPriority={eagerFirst && index === 0 ? 'high' : 'low'}
            onError={() => onSlideError?.(slide)}
          />
        ))}
      </div>
      {slides.length > 1 && (
        <div
          className="hero-carousel-dots"
          role="tablist"
          aria-label={`Choose photo in ${ariaLabel}`}
        >
          {dotIndices.map((index) => {
            const slide = slides[index];
            const isEdgeWindowDot =
              slides.length > MAX_INLINE_DOTS &&
              ((index === dotIndices[0] && index > 0) ||
                (index === dotIndices[dotIndices.length - 1] && index < slides.length - 1));
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={activeSlideIndex === index}
                aria-label={`Show ${slide.alt} (${index + 1} of ${slides.length})`}
                className={`hero-carousel-dot${activeSlideIndex === index ? ' is-active' : ''}${isEdgeWindowDot ? ' is-edge' : ''}`}
                onClick={() => scrollToSlide(index, true)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
});
