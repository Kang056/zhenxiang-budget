import { nextTick, onBeforeUnmount, onMounted, type Ref } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type RevealVariant =
  | 'fade-up'
  | 'text-fly'
  | 'stagger-cards'
  | 'rotate-in'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-pop';

function resolveVariant(el: Element): RevealVariant {
  const raw = el.getAttribute('data-reveal');
  switch (raw) {
    case 'text-fly':
    case 'stagger-cards':
    case 'rotate-in':
    case 'slide-left':
    case 'slide-right':
    case 'zoom-pop':
      return raw;
    default:
      return 'fade-up';
  }
}

function buildScrollTriggerConfig(trigger: Element): ScrollTrigger.Vars {
  return {
    trigger,
    start: 'top 92%',
    once: true,
  };
}

/**
 * 封裝全站多樣化 GSAP ScrollTrigger 滾動進場動效與生命週期清理：
 * - 支援 text-fly（文字飛入）、stagger-cards（卡片交錯浮現）、rotate-in（旋轉入場）、
 *   slide-left / slide-right（左右滑入）、zoom-pop（縮放彈入）與 fade-up（淡入上浮）
 * - 嚴格遵守 gsap.context()、onBeforeUnmount 清理與 prefers-reduced-motion
 */
export function useSectionReveal(
  containerRef: Ref<HTMLElement | null>,
  selector = '[data-reveal]',
): void {
  let ctx: gsap.Context | null = null;

  onMounted(async () => {
    await nextTick();
    const root = containerRef.value;
    if (!root || prefersReducedMotion()) {
      return;
    }

    ctx = gsap.context(() => {
      const elements = Array.from(root.querySelectorAll(selector));
      if (elements.length === 0) {
        return;
      }

      for (const el of elements) {
        const variant = resolveVariant(el);
        const scrollTrigger = buildScrollTriggerConfig(el);

        if (variant === 'text-fly') {
          gsap.from(el, {
            opacity: 0,
            x: -36,
            skewX: 3,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger,
          });
          continue;
        }

        if (variant === 'stagger-cards') {
          const children = Array.from(el.children);
          if (children.length > 0) {
            gsap.from(children, {
              opacity: 0,
              y: 30,
              scale: 0.94,
              duration: 0.58,
              stagger: 0.09,
              ease: 'back.out(1.2)',
              clearProps: 'transform,opacity',
              scrollTrigger,
            });
            continue;
          }
        }

        if (variant === 'rotate-in') {
          gsap.from(el, {
            opacity: 0,
            y: 26,
            rotation: -5,
            scale: 0.92,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger,
          });
          continue;
        }

        if (variant === 'slide-left') {
          gsap.from(el, {
            opacity: 0,
            x: -44,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger,
          });
          continue;
        }

        if (variant === 'slide-right') {
          gsap.from(el, {
            opacity: 0,
            x: 44,
            duration: 0.65,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger,
          });
          continue;
        }

        if (variant === 'zoom-pop') {
          gsap.from(el, {
            opacity: 0,
            y: 18,
            scale: 0.94,
            duration: 0.56,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger,
          });
          continue;
        }

        // 預設 fade-up
        gsap.from(el, {
          opacity: 0,
          y: 28,
          duration: 0.58,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger,
        });
      }

      ScrollTrigger.refresh();
    }, root);
  });

  onBeforeUnmount(() => {
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}
