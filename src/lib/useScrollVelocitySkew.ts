import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function useScrollVelocitySkew() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let proxy = { skew: 0 };
    const clamp = gsap.utils.clamp(-12, 12);

    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        const velocity = self.getVelocity();
        if (!Number.isFinite(velocity)) return;

        let skew = clamp(velocity / -500);
        const skewSetters = gsap.utils.toArray<HTMLElement>('.skewElem').map((el) => gsap.quickSetter(el, 'skewY', 'deg'));
        if (skewSetters.length === 0) return;

        if (Math.abs(skew) > Math.abs(proxy.skew)) {
          proxy.skew = skew;
          gsap.to(proxy, {
            skew: 0,
            duration: 0.65,
            ease: 'power3',
            overwrite: true,
            onUpdate: () => {
              skewSetters.forEach((set) => set(proxy.skew));
            },
          });
        }
      },
    });

    return () => {
      st.kill();
    };
  }, []);
}
