/**
 * watch.js — 监听 content/posts/*.md 变化，自动重新编译 posts.json
 * 用法：node watch.js
 */
const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

const POSTS_DIR = path.join(__dirname, 'content', 'posts');

function build() {
  try {
    execSync('node build.js', { stdio: 'inherit' });
  } catch (e) {
    console.error('❌ 编译失败:', e.message);
  }
}

console.log(`👀 正在监听 content/posts/ 目录...`);
console.log(`   修改任意 .md 文件后自动重编译 posts.json`);
console.log(`   按 Ctrl+C 停止\n`);

// 使用递归监听目录
let debounceTimer;
fs.watch(POSTS_DIR, { recursive: true }, (eventType, filename) => {
  if (filename && filename.endsWith('.md')) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      console.log(`📝 ${filename} 已更改 → 重新编译`);
      build();
    }, 200); // 200ms 防抖
  }
});
