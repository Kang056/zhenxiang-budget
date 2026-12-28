import '@fontsource/noto-serif-tc/600.css';
import '@fontsource/noto-serif-tc/700.css';
import './styles/tokens.css';
import './styles/motion.css';
import './styles/print.css';

import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

createApp(App).use(router).mount('#app');
