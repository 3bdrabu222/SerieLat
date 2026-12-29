Effects from [React Bits](https://reactbits.dev) (see LICENSE.md), copied in as the library intends.

Local changes:
- `motion/react` imports use the installed `framer-motion`.
- `BlurText` renders a `span`, so it can sit inside a heading. Animate Arabic by words, never letters: split letters lose their joined shapes.
- `Noise` needs `style={{ zIndex: 'auto' }}` over artwork: a numeric z-index isolates it, so its overlay blending has nothing to blend with.
- `AnimatedContent` is rewritten on IntersectionObserver + framer-motion instead of GSAP ScrollTrigger, whose cached positions go stale when rows load late.
- `CountUp` is `dir="ltr"`: in rolling mode each digit is its own box, and RTL pages would lay 200 out as 002.
