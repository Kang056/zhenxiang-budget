<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatCurrency } from '@/utils/formatters';

interface Props {
  amount: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}

const props = withDefaults(defineProps<Props>(), {
  prefix: '',
  suffix: '',
  duration: 0.72,
});

gsap.registerPlugin(ScrollTrigger);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const rootRef = ref<HTMLSpanElement | null>(null);
const displayValue = ref<number>(prefersReducedMotion() ? props.amount : 0);
const isPopping = ref<boolean>(false);

let ctx: gsap.Context | null = null;
let activeTween: gsap.core.Tween | null = null;
let popTimer: number | null = null;
let hasEnteredView = false;

const formattedText = computed(
  () => `${props.prefix}${formatCurrency(displayValue.value)}${props.suffix}`,
);

function triggerPop(): void {
  if (prefersReducedMotion() || typeof window === 'undefined') {
    return;
  }
  isPopping.value = false;
  if (popTimer !== null) {
    window.clearTimeout(popTimer);
  }
  window.requestAnimationFrame(() => {
    isPopping.value = true;
    popTimer = window.setTimeout(() => {
      isPopping.value = false;
      popTimer = null;
    }, 440);
  });
}

function animateNumber(fromValue: number, toValue: number, popOnFinish: boolean): void {
  if (prefersReducedMotion()) {
    displayValue.value = toValue;
    return;
  }

  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }

  const counter = { val: fromValue };
  activeTween = gsap.to(counter, {
    val: toValue,
    duration: props.duration,
    ease: 'power2.out',
    onUpdate: () => {
      displayValue.value = Math.round(counter.val);
    },
    onComplete: () => {
      displayValue.value = toValue;
      activeTween = null;
      if (popOnFinish) {
        triggerPop();
      }
    },
  });
}

onMounted(() => {
  const el = rootRef.value;
  if (!el || prefersReducedMotion()) {
    displayValue.value = props.amount;
    hasEnteredView = true;
    return;
  }

  ctx = gsap.context(() => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 96%',
      once: true,
      onEnter: () => {
        hasEnteredView = true;
        animateNumber(0, props.amount, true);
      },
    });
  }, el);
});

watch(
  () => props.amount,
  (nextAmount, prevAmount) => {
    if (nextAmount === prevAmount) return;
    if (!hasEnteredView || prefersReducedMotion()) {
      displayValue.value = nextAmount;
      return;
    }
    animateNumber(displayValue.value, nextAmount, true);
  },
);

onBeforeUnmount(() => {
  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }
  if (ctx) {
    ctx.revert();
    ctx = null;
  }
  if (popTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(popTimer);
    popTimer = null;
  }
});
</script>

<template>
  <span
    ref="rootRef"
    class="inline-block tabular-nums"
    :class="isPopping ? 'animate-currency-pop' : ''"
  >
    {{ formattedText }}
  </span>
</template>
