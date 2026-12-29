import { useEffect, useRef, type ReactNode } from 'react';
import { animate } from 'framer-motion';

interface AnimatedContentProps {
  children?: ReactNode;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  duration?: number;
  scale?: number;
  delay?: number;
  className?: string;
}

/** Adapted from React Bits: reveals its content once, when it scrolls into view. */
export default function AnimatedContent({ children, distance = 40, direction = 'vertical', reverse = false, duration = 0.7, scale = 1, delay = 0, className }: AnimatedContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.opacity = '';
      return;
    }
    const axis = direction === 'horizontal' ? 'X' : 'Y';
    const start = `translate${axis}(${reverse ? -distance : distance}px) scale(${scale})`;
    let controls: ReturnType<typeof animate> | undefined;
    // The untransformed box is observed, so an offset element still triggers on time.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      controls = animate(el, { opacity: [0, 1], transform: [start, `translate${axis}(0px) scale(1)`] }, { duration, delay, ease: [0.22, 1, 0.36, 1] });
      // A leftover transform would trap position: fixed children.
      controls.then(() => { el.style.transform = ''; el.style.opacity = ''; });
    }, { rootMargin: '0px 0px -6% 0px' });
    observer.observe(el);
    return () => { observer.disconnect(); controls?.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={ref} className={className} style={{ opacity: 0 }}>{children}</div>;
}
