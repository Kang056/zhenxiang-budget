import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue';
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

/**
 * 堆疊柱狀圖逐層往上疊加 GSAP 動畫：
 * - 每根柱子由最底層（segIdx=0）往最頂層一層一層長高並伴隨微彈性落位
 * - 初次捲動進入可視區觸發，且當篩選條件或資料更新時自動重播
 * - 嚴格以 gsap.context() 管理並尊重 prefers-reduced-motion
 */
export function useStackedBarReveal(
  svgRef: Ref<SVGSVGElement | null>,
  dataSignature: Ref<string>,
): void {
  let ctx: gsap.Context | null = null;
  let hasEnteredView = false;

  function playLayeredStackAnimation(): void {
    const svgEl = svgRef.value;
    if (!svgEl || prefersReducedMotion()) {
      return;
    }

    if (ctx) {
      ctx.revert();
      ctx = null;
    }

    ctx = gsap.context(() => {
      const segNodes = Array.from(svgEl.querySelectorAll<SVGRectElement>('[data-bar-seg]'));
      if (segNodes.length === 0) {
        return;
      }

      for (const rect of segNodes) {
        const colIdx = Number(rect.dataset['colIdx'] ?? '0');
        const segIdx = Number(rect.dataset['segIdx'] ?? '0');
        // 柱子由左到右微幅交錯，每根柱子內由底層往頂層逐層往上疊
        const delay = Math.min(colIdx * 0.032, 0.55) + segIdx * 0.085;

        gsap.fromTo(
          rect,
          {
            scaleY: 0,
            opacity: 0,
            transformOrigin: '50% 100%',
          },
          {
            scaleY: 1,
            opacity: 1,
            duration: 0.42,
            delay,
            ease: 'back.out(1.25)',
            clearProps: 'transform,opacity',
          },
        );
      }
    }, svgEl);
  }

  onMounted(async () => {
    await nextTick();
    const svgEl = svgRef.value;
    if (!svgEl || prefersReducedMotion()) {
      hasEnteredView = true;
      return;
    }

    ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: svgEl,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          hasEnteredView = true;
          playLayeredStackAnimation();
        },
      });
    }, svgEl);
  });

  watch(dataSignature, async (nextSig, prevSig) => {
    if (nextSig === prevSig || !hasEnteredView || prefersReducedMotion()) {
      return;
    }
    await nextTick();
    playLayeredStackAnimation();
  });

  onBeforeUnmount(() => {
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}
