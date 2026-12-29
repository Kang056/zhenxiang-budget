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
          onComplete: () => {
            window.dispatchEvent(new Event('resize'));
          },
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
 * 若跳頁 Loading 遮罩正在顯示，待遮罩退場後再播放首屏圖表動畫，避免動畫在遮罩後方被錯過
 */
function waitUntilLoaderClear(onReady: () => void): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    onReady();
    return () => {};
  }

  if (!document.querySelector('[data-testid="route-loader"]')) {
    onReady();
    return () => {};
  }

  let cancelled = false;
  let attempts = 0;
  let timerId: number | null = null;

  const check = (): void => {
    if (cancelled) return;
    attempts += 1;
    if (!document.querySelector('[data-testid="route-loader"]') || attempts >= 26) {
      onReady();
      return;
    }
    timerId = window.setTimeout(check, 100);
  };

  timerId = window.setTimeout(check, 120);

  return () => {
    cancelled = true;
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  };
}

/**
 * 堆疊柱狀圖逐層往上疊加 GSAP 動畫：
 * - 每根柱子由最底層（segIdx=0）往最頂層一層一層長高並伴隨微彈性落位
 * - 初次捲動進入可視區觸發（並自動等待跳頁 Loading 結束），資料更新時自動重播
 * - 嚴格以 gsap.context() 管理並尊重 prefers-reduced-motion
 */
export function useStackedBarReveal(
  svgRef: Ref<SVGSVGElement | null>,
  dataSignature: Ref<string>,
): void {
  let ctx: gsap.Context | null = null;
  let cancelWait: (() => void) | null = null;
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
          cancelWait = waitUntilLoaderClear(playLayeredStackAnimation);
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
    if (cancelWait) {
      cancelWait();
      cancelWait = null;
    }
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}

/**
 * 折線圖逐段往後繪製 GSAP 動畫：
 * - 折線主線以 strokeDashoffset 由左至右連續繪製延伸
 * - 數據節點沿時間軸依序彈出、平均線由左展開、面積漸層跟隨淡入
 */
export function useTrendLineReveal(
  svgRef: Ref<SVGSVGElement | null>,
  dataSignature: Ref<string>,
): void {
  let ctx: gsap.Context | null = null;
  let cancelWait: (() => void) | null = null;
  let hasEnteredView = false;

  function playTrendAnimation(): void {
    const svgEl = svgRef.value;
    if (!svgEl || prefersReducedMotion()) {
      return;
    }

    if (ctx) {
      ctx.revert();
      ctx = null;
    }

    ctx = gsap.context(() => {
      const linePath = svgEl.querySelector<SVGPathElement>('[data-trend-line]');
      const areaPath = svgEl.querySelector<SVGPathElement>('[data-trend-area]');
      const avgLine = svgEl.querySelector<SVGLineElement>('[data-trend-avg]');
      const dots = Array.from(svgEl.querySelectorAll<SVGCircleElement>('[data-trend-dot]'));

      if (avgLine) {
        gsap.fromTo(
          avgLine,
          { scaleX: 0, opacity: 0, transformOrigin: '0% 50%' },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.7,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
        );
      }

      if (linePath) {
        const totalLength = linePath.getTotalLength();
        if (totalLength > 0) {
          gsap.fromTo(
            linePath,
            {
              strokeDasharray: totalLength,
              strokeDashoffset: totalLength,
            },
            {
              strokeDashoffset: 0,
              duration: 1.25,
              ease: 'power2.inOut',
              clearProps: 'strokeDasharray,strokeDashoffset',
            },
          );
        }
      }

      if (areaPath) {
        gsap.fromTo(
          areaPath,
          { opacity: 0, scaleY: 0, transformOrigin: '50% 100%' },
          {
            opacity: 1,
            scaleY: 1,
            duration: 0.85,
            delay: 0.25,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          },
        );
      }

      if (dots.length > 0) {
        gsap.fromTo(
          dots,
          { scale: 0, opacity: 0, transformOrigin: '50% 50%' },
          {
            scale: 1,
            opacity: 1,
            duration: 0.36,
            delay: 0.12,
            stagger: Math.min(0.06, 0.95 / dots.length),
            ease: 'back.out(2)',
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
          cancelWait = waitUntilLoaderClear(playTrendAnimation);
        },
      });
    }, svgEl);
  });

  watch(dataSignature, async (nextSig, prevSig) => {
    if (nextSig === prevSig || !hasEnteredView || prefersReducedMotion()) {
      return;
    }
    await nextTick();
    playTrendAnimation();
  });

  onBeforeUnmount(() => {
    if (cancelWait) {
      cancelWait();
      cancelWait = null;
    }
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}

/**
 * 圓環佔比圖 GSAP 動態特效：
 * - 圓環本體微幅旋轉展開，各切片依序由 0 繪製出來
 * - 右側各項佔比進度條由左向右依序伸長
 */
export function useDonutChartReveal(
  wrapperRef: Ref<HTMLElement | null>,
  dataSignature: Ref<string>,
): void {
  let ctx: gsap.Context | null = null;
  let cancelWait: (() => void) | null = null;
  let hasEnteredView = false;

  function playDonutAnimation(): void {
    const rootEl = wrapperRef.value;
    if (!rootEl || prefersReducedMotion()) {
      return;
    }

    if (ctx) {
      ctx.revert();
      ctx = null;
    }

    ctx = gsap.context(() => {
      const slices = Array.from(rootEl.querySelectorAll<SVGCircleElement>('[data-donut-slice]'));
      const bars = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-donut-bar]'));

      if (slices.length > 0) {
        gsap.fromTo(
          slices,
          { opacity: 0, scale: 0.86, transformOrigin: '50% 50%' },
          {
            opacity: 1,
            scale: 1,
            duration: 0.52,
            stagger: 0.08,
            ease: 'back.out(1.5)',
            clearProps: 'transform,opacity',
          },
        );
      }

      if (bars.length > 0) {
        gsap.fromTo(
          bars,
          { scaleX: 0, transformOrigin: '0% 50%' },
          {
            scaleX: 1,
            duration: 0.6,
            delay: 0.1,
            stagger: 0.07,
            ease: 'power3.out',
            clearProps: 'transform',
          },
        );
      }
    }, rootEl);
  }

  onMounted(async () => {
    await nextTick();
    const rootEl = wrapperRef.value;
    if (!rootEl || prefersReducedMotion()) {
      hasEnteredView = true;
      return;
    }

    ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: rootEl,
        start: 'top 92%',
        once: true,
        onEnter: () => {
          hasEnteredView = true;
          cancelWait = waitUntilLoaderClear(playDonutAnimation);
        },
      });
    }, rootEl);
  });

  watch(dataSignature, async (nextSig, prevSig) => {
    if (nextSig === prevSig || !hasEnteredView || prefersReducedMotion()) {
      return;
    }
    await nextTick();
    playDonutAnimation();
  });

  onBeforeUnmount(() => {
    if (cancelWait) {
      cancelWait();
      cancelWait = null;
    }
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
  });
}

/**
 * 跨裝置（桌機＋手機）全視窗表格表頭固定 Composable：
 * - 外層容器可安全使用 overflow-x-auto 支援手機左右拖曳查看後方欄位
 * - 不限制表格總高度、不產生內部垂直捲軸
 * - 整頁往下滑動時，透過 GPU translate3d 將原生 <thead> 精準緊貼於 AppHeader 正下方
 */
export function useStickyTableHeader(wrapperRef: Ref<HTMLElement | null>): void {
  let rafId: number | null = null;

  function updateTheadPosition(): void {
    rafId = null;
    const wrapperEl = wrapperRef.value;
    if (!wrapperEl || typeof document === 'undefined') return;

    const tableEl = wrapperEl.querySelector('table');
    const theadEl = tableEl?.querySelector('thead');
    if (!tableEl || !theadEl) return;

    const headerEl = document.querySelector('header');
    const headerBottom = headerEl ? Math.round(headerEl.getBoundingClientRect().bottom) : 68;
    const tableRect = tableEl.getBoundingClientRect();
    const theadHeight = theadEl.offsetHeight;

    if (tableRect.top < headerBottom && tableRect.bottom > headerBottom + theadHeight) {
      const maxOffset = Math.max(0, tableRect.height - theadHeight);
      const offsetY = Math.min(Math.max(0, headerBottom - tableRect.top), maxOffset);
      theadEl.style.position = 'relative';
      theadEl.style.zIndex = '25';
      theadEl.style.transform = `translate3d(0, ${Math.round(offsetY)}px, 0)`;
    } else {
      theadEl.style.transform = '';
      theadEl.style.position = '';
      theadEl.style.zIndex = '';
    }
  }

  function scheduleUpdate(): void {
    if (typeof window === 'undefined' || rafId !== null) return;
    rafId = window.requestAnimationFrame(updateTheadPosition);
  }

  let resizeObserver: ResizeObserver | null = null;

  onMounted(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      const headerEl = document.querySelector('header');
      if (headerEl) resizeObserver.observe(headerEl);
      if (wrapperRef.value) resizeObserver.observe(wrapperRef.value);
    }
    scheduleUpdate();
  });

  onBeforeUnmount(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('scroll', scheduleUpdate);
    window.removeEventListener('resize', scheduleUpdate);
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  });
}
