<script setup lang="ts">
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type {
  BudgetSummaryMetrics,
  ComputedMonthlyRecord,
  ExpenseCategoryKey,
} from '@/types/budget';
import { formatInterestRate } from '@/utils/formatters';

interface Props {
  records: readonly ComputedMonthlyRecord[];
  summary: BudgetSummaryMetrics;
  selectedCategories: readonly ExpenseCategoryKey[];
  viewMode: 'table' | 'cards';
  editable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  editable: false,
});

const emit = defineEmits<{
  edit: [record: ComputedMonthlyRecord];
}>();

function isSelected(key: ExpenseCategoryKey): boolean {
  return props.selectedCategories.includes(key);
}
</script>

<template>
  <!-- 表格模式 -->
  <div
    v-if="props.viewMode === 'table'"
    class="border-border bg-surface max-h-[75vh] overflow-auto rounded-[var(--radius-card)] border shadow-[var(--shadow-card)] xl:max-h-none xl:overflow-visible"
  >
    <table class="w-full min-w-[980px] border-collapse text-right text-sm">
      <thead>
        <tr class="text-ink-secondary text-xs font-semibold">
          <th
            class="bg-surface-muted sticky top-0 left-0 z-30 px-3 py-3 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px] xl:rounded-tl-[calc(var(--radius-card)-1px)]"
          >
            年份/月份
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('electricity') && 'text-ink-muted/45'"
          >
            電費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('water') && 'text-ink-muted/45'"
          >
            水費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('gas') && 'text-ink-muted/45'"
          >
            瓦斯費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('management') && 'text-ink-muted/45'"
          >
            管理費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('telecom') && 'text-ink-muted/45'"
          >
            電信費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('extra') && 'text-ink-muted/45'"
          >
            額外支出
          </th>
          <th
            class="bg-brand-soft text-brand sticky top-0 z-20 px-3 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
          >
            單月生活合計
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-3 py-3 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
          >
            額外支出說明
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
          >
            年利率
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!isSelected('mortgage') && 'text-ink-muted/45'"
          >
            房貸
          </th>
          <th
            class="bg-surface-muted text-ink sticky top-0 z-20 px-3 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px]"
            :class="!props.editable && 'xl:rounded-tr-[calc(var(--radius-card)-1px)]'"
          >
            含房貸總計
          </th>
          <th
            v-if="props.editable"
            class="bg-surface-muted sticky top-0 z-20 px-3 py-3 text-center shadow-[inset_0_-1px_0_var(--color-border-strong)] xl:top-[68px] xl:rounded-tr-[calc(var(--radius-card)-1px)]"
          >
            操作
          </th>
        </tr>
      </thead>
      <tbody class="divide-border/70 divide-y tabular-nums">
        <tr
          v-for="record in props.records"
          :key="record.id"
          class="hover:bg-brand-soft/25 transition-colors"
        >
          <td
            class="bg-surface text-ink sticky left-0 z-10 px-3 py-2.5 text-left font-mono text-xs font-semibold"
          >
            <div class="flex items-center gap-1.5">
              <span>{{ record.id }}</span>
              <span
                v-if="record.periodIndex !== null"
                class="text-ink-muted text-[10px] font-normal"
              >
                #{{ record.periodIndex }}
              </span>
            </div>
          </td>
          <td
            class="px-2.5 py-2.5"
            :class="[
              record.electricity > 0 ? 'text-ink' : 'text-ink-muted/50',
              !isSelected('electricity') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.electricity > 0" :amount="record.electricity" />
            <template v-else>—</template>
          </td>
          <td
            class="px-2.5 py-2.5"
            :class="[
              record.water > 0 ? 'text-ink' : 'text-ink-muted/50',
              !isSelected('water') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.water > 0" :amount="record.water" />
            <template v-else>—</template>
          </td>
          <td
            class="px-2.5 py-2.5"
            :class="[
              record.gas > 0 ? 'text-ink' : 'text-ink-muted/50',
              !isSelected('gas') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.gas > 0" :amount="record.gas" />
            <template v-else>—</template>
          </td>
          <td
            class="px-2.5 py-2.5"
            :class="[
              record.management > 0 ? 'text-ink' : 'text-ink-muted/50',
              !isSelected('management') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.management > 0" :amount="record.management" />
            <template v-else>—</template>
          </td>
          <td
            class="px-2.5 py-2.5"
            :class="[
              record.telecom > 0 ? 'text-ink' : 'text-ink-muted/50',
              !isSelected('telecom') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.telecom > 0" :amount="record.telecom" />
            <template v-else>—</template>
          </td>
          <td
            class="px-2.5 py-2.5 font-medium"
            :class="[
              record.extra > 0 ? 'text-cat-extra' : 'text-ink-muted/50',
              !isSelected('extra') && 'opacity-30',
            ]"
          >
            <BaseAnimatedCurrency v-if="record.extra > 0" :amount="record.extra" />
            <template v-else>—</template>
          </td>
          <td class="bg-brand-soft/20 text-brand px-3 py-2.5 font-semibold">
            <BaseAnimatedCurrency :amount="record.livingTotal" />
          </td>
          <td
            class="text-ink-secondary max-w-[200px] truncate px-3 py-2.5 text-left text-xs"
            :title="record.extraNote"
          >
            {{ record.extraNote || '—' }}
          </td>
          <td class="px-2.5 py-2.5 font-mono text-xs">
            <span :class="record.mortgageRate === null ? 'text-accent' : 'text-ink-secondary'">
              {{ formatInterestRate(record.mortgageRate) }}
            </span>
          </td>
          <td
            class="text-ink-secondary px-2.5 py-2.5"
            :class="!isSelected('mortgage') && 'opacity-30'"
          >
            <BaseAnimatedCurrency :amount="record.mortgageAmount" />
          </td>
          <td class="bg-surface-muted/35 text-ink px-3 py-2.5 font-bold">
            <BaseAnimatedCurrency :amount="record.grandTotal" />
          </td>
          <td v-if="props.editable" class="px-3 py-2.5 text-center">
            <BaseButton size="sm" variant="secondary" @click="emit('edit', record)">
              編輯
            </BaseButton>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr
          class="border-border-strong bg-surface-muted text-ink border-t-2 font-bold tabular-nums"
        >
          <td class="bg-surface-muted sticky left-0 z-10 px-3 py-3 text-left text-xs">
            篩選項目總計（{{ props.summary.recordCount }} 期）
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.electricity" />
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.water" />
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.gas" />
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.management" />
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.telecom" />
          </td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.categoryTotals.extra" />
          </td>
          <td class="bg-brand-soft/60 text-brand px-3 py-3">
            <BaseAnimatedCurrency :amount="props.summary.totalLiving" />
          </td>
          <td class="text-ink-secondary px-3 py-3 text-left text-xs font-normal">
            所選小計：<BaseAnimatedCurrency :amount="props.summary.totalSelected" />
          </td>
          <td class="text-ink-muted px-2.5 py-3 text-xs font-normal">—</td>
          <td class="px-2.5 py-3">
            <BaseAnimatedCurrency :amount="props.summary.totalMortgage" />
          </td>
          <td class="text-ink px-3 py-3">
            <BaseAnimatedCurrency :amount="props.summary.totalGrand" />
          </td>
          <td v-if="props.editable" class="px-3 py-3" />
        </tr>
      </tfoot>
    </table>
  </div>

  <!-- 卡片檢視模式 -->
  <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
    <article
      v-for="record in props.records"
      :key="record.id"
      class="border-border bg-surface hover:border-brand/50 flex flex-col justify-between rounded-[var(--radius-card)] border p-5 shadow-[var(--shadow-card)] transition-colors"
    >
      <div>
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-ink font-mono text-base font-bold">{{ record.id }}</p>
            <p class="text-ink-muted text-xs">
              {{
                record.periodIndex !== null ? `房貸第 ${record.periodIndex} 期` : '房貸期外'
              }}・利率
              {{ formatInterestRate(record.mortgageRate) }}
            </p>
          </div>
          <BaseBadge tone="brand">
            生活 <BaseAnimatedCurrency :amount="record.livingTotal" />
          </BaseBadge>
        </div>

        <dl class="mt-4 grid grid-cols-3 gap-2 text-xs tabular-nums">
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">電費</dt>
            <dd class="text-ink mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.electricity" />
            </dd>
          </div>
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">水費</dt>
            <dd class="text-ink mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.water" />
            </dd>
          </div>
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">瓦斯費</dt>
            <dd class="text-ink mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.gas" />
            </dd>
          </div>
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">管理費</dt>
            <dd class="text-ink mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.management" />
            </dd>
          </div>
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">電信費</dt>
            <dd class="text-ink mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.telecom" />
            </dd>
          </div>
          <div class="bg-surface-muted/60 rounded-[var(--radius-control)] p-2">
            <dt class="text-ink-muted">額外支出</dt>
            <dd class="text-cat-extra mt-0.5 font-semibold">
              <BaseAnimatedCurrency :amount="record.extra" />
            </dd>
          </div>
        </dl>

        <p
          v-if="record.extraNote"
          class="bg-accent-soft/70 text-ink-secondary mt-3 rounded-[var(--radius-control)] px-3 py-1.5 text-xs"
        >
          說明：{{ record.extraNote }}
        </p>
      </div>

      <div class="border-border mt-4 flex items-center justify-between border-t pt-3">
        <div class="text-xs tabular-nums">
          <span class="text-ink-muted">
            房貸 <BaseAnimatedCurrency :amount="record.mortgageAmount" />
          </span>
          <p class="text-ink font-serif text-base font-bold">
            合計 <BaseAnimatedCurrency :amount="record.grandTotal" />
          </p>
        </div>
        <BaseButton
          v-if="props.editable"
          size="sm"
          variant="secondary"
          @click="emit('edit', record)"
        >
          編輯開銷
        </BaseButton>
      </div>
    </article>
  </div>
</template>
