import { onBeforeUnmount, onMounted, type Ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 封裝 GSAP 進場動效與生命週期清理，嚴格遵守 gsap.context() 與 prefers-reduced-motion
 */
export function useSectionReveal(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-reveal]',
): void {
  let ctx: gsap.Context | null = null;

  onMounted(() => {
    const root = containerRef.value;
    if (!root || prefersReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const targets = root.querySelectorAll(selector);
      if (targets.length === 0) {
        return;
      }
      gsap.from(targets, {
        opacity: 0,
        y: 16,
        duration: 0.48,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, root);
  });

  onBeforeUnmount(() => {
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}
