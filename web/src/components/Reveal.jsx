import { useEffect, useRef, useState } from 'react';

const ANIMATIONS = {
  up: 'translate-y-8',
  left: '-translate-x-10',
  right: 'translate-x-10',
  zoom: 'scale-95',
  fade: '',
};

// Fades its children in when they scroll into view. `delay` (ms) staggers items in a row.
export default function Reveal({ children, direction = 'up', delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}
      className={`transition duration-700 ease-out ${visible ? 'translate-x-0 translate-y-0 scale-100 opacity-100' : `opacity-0 ${ANIMATIONS[direction]}`} ${className}`}
    >
      {children}
    </div>
  );
}
