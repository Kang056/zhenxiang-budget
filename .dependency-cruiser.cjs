/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: '嚴禁循環依賴',
      from: {},
      to: { circular: true },
    },
    {
      name: 'types-layer-zero',
      severity: 'error',
      comment: 'Layer 0 types/ 嚴禁依賴其他內部層',
      from: { path: '^src/types/' },
      to: { path: '^src/(data|utils|composables|components|views|router)/' },
    },
    {
      name: 'utils-isolated-from-data-and-upper',
      severity: 'error',
      comment:
        'Layer 1 utils/ 僅允許依賴 types/ 與自身，嚴禁依賴 data/、composables/、components/、views/、router/ 或 vue',
      from: { path: '^src/utils/' },
      to: { path: '(^src/(data|composables|components|views|router)/|^node_modules/vue/)' },
    },
    {
      name: 'data-isolated-from-utils-and-upper',
      severity: 'error',
      comment: 'Layer 1 data/ 僅允許依賴 types/ 與自身',
      from: { path: '^src/data/' },
      to: { path: '^src/(utils|composables|components|views|router)/' },
    },
    {
      name: 'composables-no-upper-layers',
      severity: 'error',
      comment: 'Layer 2 composables/ 嚴禁依賴 components/、views/、router/',
      from: { path: '^src/composables/' },
      to: { path: '^src/(components|views|router)/' },
    },
    {
      name: 'ui-components-pure',
      severity: 'error',
      comment: 'Layer 3 components/ui/ 僅允許依賴 types/、utils/ 與自身',
      from: { path: '^src/components/ui/' },
      to: {
        path: '^src/(data|composables|views|router|components/(layout|charts|ledger|annual))/',
      },
    },
    {
      name: 'domain-components-no-data-or-views',
      severity: 'error',
      comment: 'Layer 3 領域元件嚴禁直接依賴 data/、views/、router/ 或非 useMotion 的 composables',
      from: { path: '^src/components/(layout|charts|ledger|annual)/' },
      to: {
        path: '^src/(data|views|router)/',
      },
    },
    {
      name: 'domain-components-only-useMotion',
      severity: 'error',
      comment: 'Layer 3 領域元件僅允許使用 useMotion 動效 composable',
      from: { path: '^src/components/(layout|charts|ledger|annual)/' },
      to: {
        path: '^src/composables/',
        pathNot: '^src/composables/useMotion\\.ts$',
      },
    },
    {
      name: 'router-only-views',
      severity: 'error',
      comment: 'Layer 5 router/ 僅允許依賴 views/',
      from: { path: '^src/router/' },
      to: { path: '^src/(data|utils|composables|components)/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
  },
};
