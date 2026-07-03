/**
 * build.js — 编译 content/posts/*.md → posts.json
 *
 * 用法：node build.js
 * 依赖：npm install gray-matter marked
 */

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

// 配置 marked（安全和美观）
marked.setOptions({
  breaks: true,       // 换行即 <br>
  gfm: true,          // GitHub Flavored Markdown
});

const POSTS_DIR = path.join(__dirname, 'content', 'posts');
const OUTPUT_FILE = path.join(__dirname, 'posts.json');

// 读取所有 .md 文件
const files = fs.readdirSync(POSTS_DIR).filter(f => f.endsWith('.md'));

const posts = files.map(filename => {
  const filePath = path.join(POSTS_DIR, filename);
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);

  // 将 Markdown 正文渲染为 HTML
  const captionHTML = marked.parse(content.trim() || '');

  return {
    id: filename.replace(/\.md$/, ''),
    type: data.type || 'photo',
    title: data.title || '未命名',
    date: data.date || '',
    cover: data.cover || null,
    photos: data.photos || [],
    caption: captionHTML,
    tags: data.tags || [],
  };
});

// 按日期倒序排列
posts.sort((a, b) => new Date(b.date) - new Date(a.date));

// 写入 posts.json
fs.writeFileSync(OUTPUT_FILE, JSON.stringify(posts, null, 2), 'utf-8');

console.log(`✅ 编译完成：${posts.length} 条内容 → posts.json`);
