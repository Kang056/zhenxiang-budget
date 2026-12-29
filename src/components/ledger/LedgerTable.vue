<script setup lang="ts">
import { computed, ref } from 'vue';
import CategoryDonutChart from '@/components/charts/CategoryDonutChart.vue';
import BaseAnimatedCurrency from '@/components/ui/BaseAnimatedCurrency.vue';
import BaseBadge from '@/components/ui/BaseBadge.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import type {
  BudgetSummaryMetrics,
  CategoryShareItem,
  ComputedMonthlyRecord,
  ExpenseCategoryKey,
} from '@/types/budget';
import { computeCategoryShares } from '@/utils/budgetStats';
import { formatInterestRate, formatPercent } from '@/utils/formatters';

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

const expandedId = ref<string | null>(null);
const chartIncludeMortgage = ref<boolean>(false);

const totalColumnCount = computed(() => (props.editable ? 13 : 12));

function isSelected(key: ExpenseCategoryKey): boolean {
  return props.selectedCategories.includes(key);
}

function toggleExpand(id: string): void {
  expandedId.value = expandedId.value === id ? null : id;
}

function getMonthShares(record: ComputedMonthlyRecord): readonly CategoryShareItem[] {
  return computeCategoryShares([record], chartIncludeMortgage.value);
}
</script>

<template>
  <!-- 表格模式（不限制高度，整頁捲動時表頭以 position: sticky 固定於頁首下方） -->
  <div
    v-if="props.viewMode === 'table'"
    class="border-border bg-surface overflow-x-clip rounded-[var(--radius-card)] border shadow-[var(--shadow-card)]"
  >
    <table class="w-full border-collapse text-right text-sm">
      <thead>
        <tr class="text-ink-secondary text-xs font-semibold">
          <th
            class="bg-surface-muted sticky top-0 z-20 rounded-tl-[calc(var(--radius-card)-1px)] px-3 py-3 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
          >
            年份/月份
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('electricity') && 'text-ink-muted/45'"
          >
            電費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('water') && 'text-ink-muted/45'"
          >
            水費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('gas') && 'text-ink-muted/45'"
          >
            瓦斯費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('management') && 'text-ink-muted/45'"
          >
            管理費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('telecom') && 'text-ink-muted/45'"
          >
            電信費
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('extra') && 'text-ink-muted/45'"
          >
            額外支出
          </th>
          <th
            class="bg-brand-soft text-brand sticky top-0 z-20 px-3 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
          >
            單月生活合計
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-3 py-3 text-left shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
          >
            額外支出說明
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
          >
            年利率
          </th>
          <th
            class="bg-surface-muted sticky top-0 z-20 px-2.5 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!isSelected('mortgage') && 'text-ink-muted/45'"
          >
            房貸
          </th>
          <th
            class="bg-surface-muted text-ink sticky top-0 z-20 px-3 py-3 shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
            :class="!props.editable && 'rounded-tr-[calc(var(--radius-card)-1px)]'"
          >
            含房貸總計
          </th>
          <th
            v-if="props.editable"
            class="bg-surface-muted sticky top-0 z-20 rounded-tr-[calc(var(--radius-card)-1px)] px-3 py-3 text-center shadow-[inset_0_-1px_0_var(--color-border-strong)] lg:top-[68px]"
          >
            操作
          </th>
        </tr>
      </thead>
      <tbody class="divide-border/70 divide-y tabular-nums">
        <template v-for="record in props.records" :key="record.id">
          <tr
            class="hover:bg-brand-soft/25 cursor-pointer transition-colors"
            :class="expandedId === record.id ? 'bg-brand-soft/30' : ''"
            :aria-expanded="expandedId === record.id"
            @click="toggleExpand(record.id)"
          >
            <td class="text-ink px-3 py-2.5 text-left font-mono text-xs font-semibold">
              <div class="flex items-center gap-1.5">
                <span
                  class="text-brand inline-block text-[11px] transition-transform duration-200"
                  :class="expandedId === record.id ? 'rotate-90' : ''"
                  aria-hidden="true"
                >
                  ▸
                </span>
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
            <td v-if="props.editable" class="px-3 py-2.5 text-center" @click.stop>
              <BaseButton size="sm" variant="secondary" @click="emit('edit', record)">
                編輯
              </BaseButton>
            </td>
          </tr>

          <!-- 點擊月份展開之當月支出圖表 -->
          <tr
            v-if="expandedId === record.id"
            data-testid="ledger-month-chart-row"
            class="bg-canvas/70"
          >
            <td :colspan="totalColumnCount" class="p-4 text-left sm:p-5">
              <div
                class="border-border bg-surface animate-fade-slide-up rounded-[var(--radius-card)] border p-4 shadow-[var(--shadow-card)] sm:p-5"
              >
                <div
                  class="border-border/70 mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
                >
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-ink font-serif text-base font-bold">
                      {{ record.id }} 當月支出結構圖表
                    </span>
                    <BaseBadge tone="brand">
                      生活合計 <BaseAnimatedCurrency :amount="record.livingTotal" />
                    </BaseBadge>
                    <BaseBadge tone="neutral">
                      房貸 <BaseAnimatedCurrency :amount="record.mortgageAmount" />（{{
                        formatInterestRate(record.mortgageRate)
                      }}）
                    </BaseBadge>
                  </div>

                  <div class="flex items-center gap-3">
                    <label
                      class="text-ink-secondary inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium"
                    >
                      <input
                        v-model="chartIncludeMortgage"
                        type="checkbox"
                        class="accent-brand h-3.5 w-3.5"
                      />
                      圖表納入房貸
                    </label>
                    <BaseButton size="sm" variant="ghost" @click="expandedId = null">
                      收合圖表 ✕
                    </BaseButton>
                  </div>
                </div>

                <div class="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.1fr_1fr]">
                  <CategoryDonutChart
                    :items="getMonthShares(record)"
                    :title="`${record.id} 支出佔比分布`"
                    :center-label="chartIncludeMortgage ? '含房貸總計' : '生活開銷合計'"
                  />

                  <div class="space-y-3">
                    <h4 class="text-ink font-serif text-sm font-bold">各項開銷金額長條比較</h4>
                    <div class="space-y-2.5">
                      <div
                        v-for="item in getMonthShares(record)"
                        :key="item.key"
                        class="space-y-1 text-xs"
                      >
                        <div class="flex items-center justify-between gap-2 tabular-nums">
                          <span class="text-ink inline-flex items-center gap-1.5 font-medium">
                            <span
                              class="h-2.5 w-2.5 shrink-0 rounded-full"
                              :style="{ backgroundColor: item.colorVar }"
                              aria-hidden="true"
                            />
                            {{ item.label }}
                          </span>
                          <span class="text-ink-secondary font-mono">
                            <BaseAnimatedCurrency :amount="item.amount" />
                            <span class="text-ink-muted ml-1">
                              ({{ formatPercent(item.percentage) }})
                            </span>
                          </span>
                        </div>
                        <div class="bg-surface-muted h-2.5 w-full overflow-hidden rounded-full">
                          <div
                            class="h-full rounded-full transition-all duration-300"
                            :style="{
                              width: `${Math.max(item.amount > 0 ? 3 : 0, Math.min(100, item.percentage * 100))}%`,
                              backgroundColor: item.colorVar,
                            }"
                          />
                        </div>
                      </div>
                    </div>

                    <p
                      v-if="record.extraNote"
                      class="bg-accent-soft/75 text-accent rounded-[var(--radius-control)] px-3 py-2 text-xs leading-relaxed"
                    >
                      額外支出備註：{{ record.extraNote }}
                    </p>
                  </div>
                </div>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
      <tfoot>
        <tr
          class="border-border-strong bg-surface-muted text-ink border-t-2 font-bold tabular-nums"
        >
          <td class="bg-surface-muted px-3 py-3 text-left text-xs">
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
      class="border-border bg-surface hover:border-brand/50 flex cursor-pointer flex-col justify-between rounded-[var(--radius-card)] border p-5 shadow-[var(--shadow-card)] transition-colors"
      :class="expandedId === record.id ? 'border-brand md:col-span-2 xl:col-span-3' : ''"
      @click="toggleExpand(record.id)"
    >
      <div>
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-ink flex items-center gap-1.5 font-mono text-base font-bold">
              <span
                class="text-brand inline-block text-xs transition-transform duration-200"
                :class="expandedId === record.id ? 'rotate-90' : ''"
                aria-hidden="true"
              >
                ▸
              </span>
              {{ record.id }}
            </p>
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

        <!-- 卡片展開當月支出圖表 -->
        <div
          v-if="expandedId === record.id"
          data-testid="ledger-month-chart-row"
          class="border-border/80 mt-4 border-t pt-4"
          @click.stop
        >
          <div class="mb-3 flex items-center justify-between gap-2">
            <span class="text-ink font-serif text-sm font-bold">{{ record.id }} 當月支出圖表</span>
            <label
              class="text-ink-secondary inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium"
            >
              <input
                v-model="chartIncludeMortgage"
                type="checkbox"
                class="accent-brand h-3.5 w-3.5"
              />
              納入房貸
            </label>
          </div>
          <CategoryDonutChart
            :items="getMonthShares(record)"
            :title="`${record.id} 支出佔比分布`"
            :center-label="chartIncludeMortgage ? '含房貸總計' : '生活開銷合計'"
          />
        </div>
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
          @click.stop="emit('edit', record)"
        >
          編輯開銷
        </BaseButton>
      </div>
    </article>
  </div>
</template>
