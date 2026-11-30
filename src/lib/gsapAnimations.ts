import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

export function ensureGsapRegistered() {
  if (!registered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animateStaggerReveal(
  container: HTMLElement | null,
  selector: string,
  options?: { y?: number; duration?: number; stagger?: number; scrollTrigger?: boolean },
): gsap.Context | null {
  if (!container || prefersReducedMotion()) return null;

  try {
    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      const targets = container.querySelectorAll(selector);
      if (targets.length === 0) return;

      gsap.fromTo(
        targets,
        { opacity: 0, y: options?.y ?? 18 },
        {
          opacity: 1,
          y: 0,
          duration: options?.duration ?? 0.55,
          stagger: options?.stagger ?? 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          ...(options?.scrollTrigger
            ? {
                scrollTrigger: {
                  trigger: container,
                  start: 'top 92%',
                  once: true,
                },
              }
            : {}),
        },
      );
    }, container);

    return ctx;
  } catch {
    return null;
  }
}
