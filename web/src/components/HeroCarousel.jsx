import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { heroSlides } from '../data/content';
import { GoldUnderline } from './Decor';

const SLIDE_DURATION = 6000;

export default function HeroCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(() => setCurrent((current + 1) % heroSlides.length), SLIDE_DURATION);
    return () => clearTimeout(timer);
  }, [current, paused]);

  // Parallax: the photos move slower than the page while the hero scrolls out of view.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frame = 0;
    function handleScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const offset = Math.min(window.scrollY, 700) * 0.25;
        sectionRef.current?.style.setProperty('--parallax', `${offset}px`);
      });
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  function showPrevious() {
    setCurrent((current - 1 + heroSlides.length) % heroSlides.length);
  }

  function showNext() {
    setCurrent((current + 1) % heroSlides.length);
  }

  return (
    <section
      ref={sectionRef}
      className="relative h-[500px] overflow-hidden bg-beige sm:h-[440px] lg:h-[430px]"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {heroSlides.map((slide, index) => (
        <div
          key={slide.kicker}
          className={`absolute inset-0 transition-opacity duration-1000 ${index === current ? 'opacity-100' : 'opacity-0'}`}
          aria-hidden={index !== current}
          aria-label={slide.kicker}
          inert={index !== current}
        >
          <img
            src={slide.scene}
            alt=""
            fetchPriority={index === 0 ? 'high' : 'auto'}
            className="absolute inset-x-0 -top-12 h-[calc(100%+6rem)] w-full object-cover [transform:translateY(var(--parallax,0px))]"
          />
          {/* Craft photo on the left edge, fading into the landscape. */}
          <div className="absolute inset-y-0 left-0 hidden w-[34%] [mask-image:linear-gradient(to_right,black_55%,transparent)] sm:block">
            <img
              src={slide.panel}
              alt=""
              className={`h-full w-full object-cover transition-transform duration-[7000ms] ease-out [transform-origin:center] ${index === current ? 'scale-110' : 'scale-100'}`}
            />
          </div>
          {/* Soft cream glow keeps the text readable over the photos. */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,248,239,0.88)_0%,rgba(255,248,239,0.6)_36%,rgba(255,248,239,0)_68%)]" />

          {index === current && (
            <div className="relative z-10 flex h-full items-center justify-center px-6 text-center">
              <div className="max-w-2xl">
                <h1 className="animate-fade-up font-script text-3xl leading-tight text-ink sm:text-4xl lg:text-5xl">
                  {slide.title}
                </h1>
                <p className="animate-fade-up font-script text-6xl leading-none font-bold text-maroon [animation-delay:150ms] sm:text-7xl lg:text-8xl">
                  {slide.highlight}
                </p>
                <GoldUnderline className="animate-fade-up mx-auto mt-2 h-4 w-56 [animation-delay:300ms] sm:w-80" />
                <p className="animate-fade-up mx-auto mt-4 max-w-md text-base font-medium text-cocoa [animation-delay:450ms] sm:text-lg">
                  {slide.text}
                </p>
                <div className="animate-fade-up mt-6 [animation-delay:600ms]">
                  <Link to={slide.link} className="btn btn-primary px-8 py-3 text-base">
                    Shop Now <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}


      <button
        type="button"
        onClick={showPrevious}
        aria-label="Previous slide"
        className="absolute top-1/2 left-3 z-20 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white/80 bg-ink/30 text-white backdrop-blur transition hover:bg-maroon sm:flex lg:left-6"
      >
        <ChevronLeft size={24} />
      </button>
      <button
        type="button"
        onClick={showNext}
        aria-label="Next slide"
        className="absolute top-1/2 right-3 z-20 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white/80 bg-ink/30 text-white backdrop-blur transition hover:bg-maroon sm:flex lg:right-6"
      >
        <ChevronRight size={24} />
      </button>

      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {heroSlides.map((slide, index) => (
          <button
            key={slide.kicker}
            type="button"
            onClick={() => setCurrent(index)}
            aria-label={`Show slide ${index + 1}: ${slide.kicker}`}
            aria-current={index === current}
            className={`h-2.5 cursor-pointer rounded-full transition-all ${index === current ? 'w-8 bg-maroon' : 'w-2.5 bg-maroon/40 hover:bg-maroon/70'}`}
          />
        ))}
      </div>
    </section>
  );
}
