import { startJournal } from './src/journal.js';

async function initialize() {
    try {
        const journal = await startJournal();
        if (!journal) return;
        window.PuppyJournal = journal;
        window.dispatchEvent(new CustomEvent('puppyjournal:ready', { detail: journal }));
    } catch (error) {
        console.error('[PuppyJournal] 初始化失败', error);
        window.toastr?.error('请刷新页面后重试，详细错误见控制台。', '嘎嘎手账加载失败');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
} else {
    initialize();
}
