import { createRouter, createWebHashHistory } from 'vue-router';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'overview',
      component: () => import('@/views/OverviewView.vue'),
      meta: { title: '總覽儀表板｜振翔居家收支總覽' },
    },
    {
      path: '/ledger',
      name: 'ledger',
      component: () => import('@/views/LedgerView.vue'),
      meta: { title: '月度帳本與篩選｜振翔居家收支總覽' },
    },
    {
      path: '/analytics',
      name: 'analytics',
      component: () => import('@/views/AnalyticsView.vue'),
      meta: { title: '歷年統計與圖表｜振翔居家收支總覽' },
    },
    {
      path: '/annual',
      name: 'annual',
      component: () => import('@/views/AnnualExpensesView.vue'),
      meta: { title: '年度固定支出｜振翔居家收支總覽' },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.afterEach((to) => {
  const title = to.meta['title'];
  if (typeof title === 'string') {
    document.title = title;
  }
});

export default router;
