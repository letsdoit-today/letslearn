import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const rootDir = path.join(__dirname, '..');
export const demosPath = path.join(rootDir, 'src', 'lib', 'demos.json');
export const SITE_URL = 'https://learn.letsdoit.today';

// 首页会渲染整份 demo 列表，因此这些路径的改动对首页是真实的内容变化
export const HOME_PATHS = ['src/lib/demos.json', 'index.html', 'src/App.tsx', 'src/components/Dashboard.tsx'];

export function readDemos() {
  const demos = JSON.parse(fs.readFileSync(demosPath, 'utf-8'));
  if (!Array.isArray(demos) || demos.length === 0) {
    throw new Error('demos.json 为空或格式不正确，应为一个非空数组');
  }
  const seen = new Set();
  for (const demo of demos) {
    if (!demo || typeof demo.slug !== 'string' || typeof demo.path !== 'string') {
      throw new Error(`demos.json 中存在缺少 slug/path 的条目: ${JSON.stringify(demo)}`);
    }
    const normalized = demo.path.replace(/^\/+|\/+$/g, '');
    if (normalized !== demo.slug) {
      throw new Error(`path 与 slug 不一致: path="${demo.path}" slug="${demo.slug}"`);
    }
    if (seen.has(demo.slug)) {
      throw new Error(`demos.json 中存在重复 slug: ${demo.slug}`);
    }
    seen.add(demo.slug);
  }
  return demos;
}

// 从 src/demos/*.tsx 的 `const SLUG = '...'` 反查每个 slug 对应的组件文件，
// 使 lastmod 能跟随页面自身改动，而不是所有页面共用 demos.json 的提交时间。
// 路径统一用正斜杠，便于与 `git diff --name-only` 的输出直接比对。
export function resolveDemoSources() {
  const demosDir = path.join(rootDir, 'src', 'demos');
  if (!fs.existsSync(demosDir)) return new Map();
  const sources = new Map();
  for (const file of fs.readdirSync(demosDir).filter((name) => name.endsWith('.tsx'))) {
    const content = fs.readFileSync(path.join(demosDir, file), 'utf-8');
    const matched = content.match(/const SLUG = '([^']+)'/);
    if (matched) sources.set(matched[1], path.posix.join('src', 'demos', file));
  }
  return sources;
}

export function demoUrl(slug) {
  return `${SITE_URL}/${slug}/`;
}

export function homeUrl() {
  return `${SITE_URL}/`;
}