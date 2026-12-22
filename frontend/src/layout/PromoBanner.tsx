import { useEffect, useState, type ReactNode } from 'react';
import { BagIllustration, PillsIllustration, TrackIllustration } from './illustrations.tsx';

type Slide = {
  tag: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  art: ReactNode;
  tone: string;
};

// Featured messages on the home page. Front-end only, no prices or brand names.
const slides: Slide[] = [
  {
    tag: 'New on PharmaLink',
    title: 'Reserve now, pay at the pharmacy',
    text: 'Hold your medicine for free. Pay only when you pick it up.',
    cta: 'Find a medicine',
    href: '#search',
    art: <BagIllustration />,
    tone: 'green',
  },
  {
    tag: 'Winter care',
    title: 'Stay ready for cold season',
    text: 'Check which pharmacies near you have your usual medicines in stock.',
    cta: 'Search near me',
    href: '#search',
    art: <PillsIllustration />,
    tone: 'peach',
  },
  {
    tag: 'Always in the loop',
    title: 'Track every reservation',
    text: 'Use your PL code to see if your order is ready or already collected.',
    cta: 'Track my reservation',
    href: '#track',
    art: <TrackIllustration />,
    tone: 'blue',
  },
];

export function PromoBanner() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const goTo = (href: string) => {
    if (href === '#search') {
      document.querySelector<HTMLInputElement>('.search-form input')?.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      className="promo"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="promo-viewport">
        <div className="promo-track" style={{ transform: `translateX(-${index * 100}%)` }}>
          {slides.map((slide, i) => (
            <article
              key={slide.title}
              className={`promo-slide tone-${slide.tone}`}
              aria-hidden={i !== index}
            >
              <div className="promo-copy">
                <span className="promo-tag">{slide.tag}</span>
                <h2>{slide.title}</h2>
                <p>{slide.text}</p>
                <a
                  href={slide.href}
                  className="promo-cta"
                  tabIndex={i === index ? 0 : -1}
                  onClick={() => goTo(slide.href)}
                >
                  {slide.cta}
                </a>
              </div>
              <div className="promo-art">{slide.art}</div>
            </article>
          ))}
        </div>
      </div>

      <div className="promo-dots">
        {slides.map((slide, i) => (
          <button
            key={slide.title}
            type="button"
            className={i === index ? 'active' : ''}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </section>
  );
}
