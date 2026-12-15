import fs from 'fs';
import path from 'path';
import { load as loadYaml } from 'js-yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkFrontmatter from 'remark-frontmatter';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import 'katex/contrib/mhchem';

import { rootDir, readDemos } from '../demo-sources.js';
import { readTopics } from './hubs.js';

const QUESTIONS_DIR = path.join(rootDir, 'src', 'questions');
const PUBLIC_DIR = path.join(rootDir, 'public');

const QUESTION_TYPES = ['single', 'multiple', 'judge', 'fill', 'calc'];

const OPTION_MARKER = /^\s*([A-H])\s*[.、．:：)]\s*/;

const SECTION_OPTIONS = ['选项'];
const SECTION_ANALYSIS = ['解析', '答案解析'];

const DEFAULT_BLANK_WIDTH = 30;

const mdParser = unified()
  .use(remarkParse)
  .use(remarkMath)
  .use(remarkFrontmatter, ['yaml']);

const htmlProcessor = unified()
  .use(remarkRehype)
  .use(rehypeKatex, { strict: 'ignore' })
  .use(rehypeStringify);

function toHtml(nodes) {
  const tree = { type: 'root', children: nodes };
  const hast = htmlProcessor.runSync(tree);
  return htmlProcessor.stringify(hast);
}

function nodeText(node) {
  if (!node) return '';
  if (node.value && typeof node.value === 'string') return node.value;
  if (!node.children) return '';
  return node.children.map(nodeText).join('');
}

function stripPrefixInParagraph(paragraph) {
  const first = paragraph.children && paragraph.children[0];
  if (!first || first.type !== 'text') return null;
  const matched = first.value.match(OPTION_MARKER);
  if (!matched) return null;
  first.value = first.value.slice(matched[0].length);
  return matched[1];
}

function cloneNodes(nodes) {
  return JSON.parse(JSON.stringify(nodes));
}

const BLANK_TOKEN = '{{blank}}';

// 把公式中的空白标记拆成「公式片段 + 空白占位 + 公式片段」，让空白最终由
// <span class="blank"> 承担宽度，从而保证宽度以毫米计且不随字号变化。
// 只允许出现在公式的最外层：嵌在分组或命令参数里时无法拆分，直接报错。
function splitMathBlanks(value) {
  const parts = [];
  let buffer = '';
  let depth = 0;
  let index = 0;
  while (index < value.length) {
    if (value.startsWith(BLANK_TOKEN, index)) {
      if (depth !== 0) return null;
      parts.push(buffer);
      buffer = '';
      index += BLANK_TOKEN.length;
      continue;
    }
    const char = value[index];
    if (char === '\\') {
      buffer += value.slice(index, index + 2);
      index += 2;
      continue;
    }
    if (char === '{') depth += 1;
    if (char === '}') depth -= 1;
    buffer += char;
    index += 1;
  }
  parts.push(buffer);
  return parts;
}

function makeMathSegment(template, value) {
  let segment = value;
  if (segment.startsWith('^') || segment.startsWith('_')) segment = `{}${segment}`;
  const node = cloneNodes([template])[0];
  delete node.position;
  node.value = segment;
  if (node.data) node.data.hChildren = [{ type: 'text', value: segment }];
  return node;
}

function expandMathBlanks(nodes, file, errors) {
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (node.type === 'inlineMath' && node.value.includes(BLANK_TOKEN)) {
      const parts = splitMathBlanks(node.value);
      if (!parts) {
        errors.push(`${file}: 空白标记不能位于公式的分组或命令参数内部，请移到公式外`);
        continue;
      }
      const replacement = [];
      parts.forEach((part, partIndex) => {
        if (partIndex > 0) replacement.push({ type: 'text', value: BLANK_TOKEN });
        if (part.trim() !== '') replacement.push(makeMathSegment(node, part));
      });
      nodes.splice(index, 1, ...replacement);
      index += replacement.length - 1;
      continue;
    }
    if (node.type === 'math' && node.value.includes(BLANK_TOKEN)) {
      errors.push(`${file}: 行间公式内不支持空白标记，请改用行内公式`);
      continue;
    }
    if (node.children) expandMathBlanks(node.children, file, errors);
  }
}

function findSectionIndex(children, markers) {
  return children.findIndex(
    node => node.type === 'heading' && node.depth === 2 && markers.includes(nodeText(node).trim().replace(/[：:]/g, ''))
  );
}

function parseOptions(nodes, file, errors) {
  const listNode = nodes.find(node => node.type === 'list');
  if (!listNode) {
    errors.push(`${file}: 「选项」小节缺少列表，请用 - A. ... 的形式书写选项`);
    return [];
  }

  const options = [];
  let autoKey = 'A';
  for (const item of listNode.children) {
    const paragraph = item.children && item.children[0];
    if (!paragraph || paragraph.type !== 'paragraph') {
      errors.push(`${file}: 选项必须是一行一个的段落，不支持嵌套内容`);
      continue;
    }
    const cloned = cloneNodes(item.children);
    const key = stripPrefixInParagraph(cloned[0]);
    const finalKey = key || autoKey;
    options.push({ key: finalKey, html: toHtml(cloned) });
    autoKey = String.fromCharCode(finalKey.charCodeAt(0) + 1);
  }
  return options;
}

function normalizeAnswer(raw) {
  if (raw === undefined || raw === null) return null;
  if (Array.isArray(raw)) return raw.map(item => String(item).trim()).filter(Boolean);
  return [String(raw).trim()].filter(Boolean);
}

function defaultBlankLines(type) {
  return type === 'calc' ? 6 : 0;
}

function validateFigure(figure, file, errors) {
  if (!figure) return null;
  if (typeof figure !== 'string' || !figure.startsWith('/')) {
    errors.push(`${file}: figure 必须是以 / 开头的 public 路径，例如 /figures/xxx.svg`);
    return null;
  }
  const target = path.join(PUBLIC_DIR, figure.replace(/^\/+/, ''));
  if (!fs.existsSync(target)) {
    errors.push(`${file}: figure 指向的文件不存在：public${figure}`);
    return null;
  }
  return figure;
}

function parseQuestionFile(file, demoSlug, errors) {
  const source = fs.readFileSync(file, 'utf8');
  const tree = mdParser.parse(source);
  const yamlNode = tree.children.find(node => node.type === 'yaml');
  if (!yamlNode) {
    errors.push(`${file}: 缺少 frontmatter`);
    return null;
  }

  let meta;
  try {
    meta = loadYaml(yamlNode.value) || {};
  } catch (err) {
    errors.push(`${file}: frontmatter 不是合法 YAML（${err.message}）`);
    return null;
  }

  const body = tree.children.filter(node => node.type !== 'yaml' && node.type !== 'position');

  const optionIdx = findSectionIndex(body, SECTION_OPTIONS);
  const analysisIdx = findSectionIndex(body, SECTION_ANALYSIS);

  const stemNodes = body.slice(0, optionIdx === -1 ? (analysisIdx === -1 ? body.length : analysisIdx) : optionIdx);
  let optionNodes = [];
  let analysisNodes = [];

  if (optionIdx !== -1) {
    optionNodes = body.slice(optionIdx + 1, analysisIdx === -1 ? body.length : analysisIdx);
  }
  if (analysisIdx !== -1) {
    analysisNodes = body.slice(analysisIdx + 1);
  }

  if (stemNodes.length === 0) {
    errors.push(`${file}: 题干为空`);
    return null;
  }

  const id = typeof meta.id === 'string' ? meta.id.trim() : '';
  if (!id) {
    errors.push(`${file}: frontmatter 缺少 id`);
    return null;
  }

  const type = typeof meta.type === 'string' ? meta.type.trim() : 'single';
  if (!QUESTION_TYPES.includes(type)) {
    errors.push(`${file}: type 必须是 ${QUESTION_TYPES.join(' / ')} 之一，当前为 ${type}`);
    return null;
  }

  const demos = Array.isArray(meta.demos) ? meta.demos.map(item => String(item).trim()).filter(Boolean) : [];
  if (demos.length === 0) {
    errors.push(`${file}: frontmatter 缺少 demos，至少声明一个知识点`);
    return null;
  }
  if (demos[0] !== demoSlug) {
    errors.push(`${file}: demos[0] 必须是所在目录名 ${demoSlug}，当前为 ${demos[0]}`);
  }

  const answer = normalizeAnswer(meta.answer);
  if (!answer || answer.length === 0) {
    errors.push(`${file}: frontmatter 缺少 answer`);
    return null;
  }

  if (type === 'single' && answer.length !== 1) {
    errors.push(`${file}: 单选题 answer 只能是单个选项`);
  }
  if (type === 'multiple' && answer.length < 2) {
    errors.push(`${file}: 多选题 answer 至少两个选项`);
  }

  const options = optionIdx === -1 ? [] : parseOptions(optionNodes, file, errors);
  if (type === 'single' || type === 'multiple') {
    if (options.length < 2) {
      errors.push(`${file}: ${type === 'single' ? '单选' : '多选'}题至少需要两个选项`);
    }
    for (const item of answer) {
      if (!options.some(option => option.key === item)) {
        errors.push(`${file}: answer 中的 ${item} 不在选项范围内`);
      }
    }
  }
  if (type === 'judge' && !['对', '错', '正确', '错误', '√', '×'].includes(answer[0])) {
    errors.push(`${file}: 判断题 answer 必须是 对 / 错`);
  }

  const blankWidthRaw = meta.blankWidth === undefined ? DEFAULT_BLANK_WIDTH : Number(meta.blankWidth);
  if (!Number.isFinite(blankWidthRaw) || blankWidthRaw < 8 || blankWidthRaw > 80) {
    errors.push(`${file}: blankWidth 必须在 8-80 之间（单位 mm）`);
  }
  const blankLinesRaw = meta.blankLines === undefined ? defaultBlankLines(type) : Number(meta.blankLines);
  if (!Number.isFinite(blankLinesRaw) || blankLinesRaw < 0 || blankLinesRaw > 20) {
    errors.push(`${file}: blankLines 必须在 0-20 之间`);
  }

  const figure = validateFigure(meta.figure, file, errors);

  const blankWidth = Number.isFinite(blankWidthRaw) ? blankWidthRaw : DEFAULT_BLANK_WIDTH;
  const blankSpan = `<span class="blank" style="width:${blankWidth}mm"></span>`;
  const stemForHtml = cloneNodes(stemNodes);
  expandMathBlanks(stemForHtml, file, errors);
  const stemHtml = toHtml(stemForHtml).split(BLANK_TOKEN).join(blankSpan);
  let analysisHtml = null;
  if (analysisNodes.length > 0) {
    const analysisForHtml = cloneNodes(analysisNodes);
    expandMathBlanks(analysisForHtml, file, errors);
    analysisHtml = toHtml(analysisForHtml).split(BLANK_TOKEN).join(blankSpan);
  }

  if (stemHtml.includes(BLANK_TOKEN)) {
    errors.push(`${file}: 空白标记未生效`);
  }

  return {
    id,
    type,
    difficulty: Number.isFinite(Number(meta.difficulty)) ? Number(meta.difficulty) : 2,
    source: file,
    demoSlug,
    demos,
    stemHtml,
    figure,
    options: options.length > 0 ? options : null,
    answer,
    analysisHtml,
    blankWidth,
    blankLines: Number.isFinite(blankLinesRaw) ? blankLinesRaw : defaultBlankLines(type)
  };
}

function listPaperDirs(errors) {
  if (!fs.existsSync(QUESTIONS_DIR)) return [];
  const dirs = fs
    .readdirSync(QUESTIONS_DIR, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
  return dirs;
}

function buildIntro(demo, questions) {
  const introFile = path.join(QUESTIONS_DIR, demo.slug, 'intro.md');
  if (fs.existsSync(introFile)) {
    const tree = mdParser.parse(fs.readFileSync(introFile, 'utf8'));
    const yamlNode = tree.children.find(node => node.type === 'yaml');
    let meta = {};
    if (yamlNode) {
      try {
        meta = loadYaml(yamlNode.value) || {};
      } catch {
        meta = {};
      }
    }
    const nodes = tree.children.filter(node => node.type !== 'yaml');
    return {
      html: toHtml(nodes),
      showIdentity: meta.identity === false ? false : true
    };
  }

  const counts = {};
  for (const question of questions) {
    counts[question.type] = (counts[question.type] || 0) + 1;
  }
  const typeNames = { single: '单选题', multiple: '多选题', judge: '判断题', fill: '填空题', calc: '解答题' };
  const parts = Object.keys(typeNames)
    .filter(type => counts[type])
    .map(type => `${counts[type]} 道${typeNames[type]}`);
  return {
    html: `<p>本卷围绕「${demo.name}」整理了 ${questions.length} 道练习，包含${parts.join('、')}。建议先动手操作演示、观察规律，再独立完成本卷，书写时保留推导过程。</p>`,
    showIdentity: true
  };
}

export function collectPapers() {
  const errors = [];
  const warnings = [];
  const demos = readDemos();
  const demoMap = new Map(demos.map(demo => [demo.slug, demo]));
  // 试卷归属的章节显示名由 topics.json 派生，demos.json 只存 topicSlug
  const topicTitleBySlug = new Map(readTopics().map(topic => [topic.slug, topic.title]));
  const dirs = listPaperDirs();

  const allQuestions = [];
  const seenIds = new Map();

  for (const slug of dirs) {
    if (!demoMap.has(slug)) {
      errors.push(`src/questions/${slug}: 目录名 ${slug} 不在 demos.json 中，无法归属知识点`);
      continue;
    }

    const dir = path.join(QUESTIONS_DIR, slug);
    const files = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'intro.md')
      .map(entry => entry.name)
      .sort();

    for (const name of files) {
      const file = path.join(dir, name);
      const question = parseQuestionFile(file, slug, errors);
      if (!question) continue;

      if (seenIds.has(question.id)) {
        errors.push(`${file}: id ${question.id} 与 ${seenIds.get(question.id)} 重复`);
        continue;
      }
      seenIds.set(question.id, file);

      for (const target of question.demos) {
        if (!demoMap.has(target)) {
          errors.push(`${file}: demos 中的 ${target} 不在 demos.json 中`);
        }
      }
      if (question.demos.length > 3) {
        warnings.push(`${file}: 单题挂载 ${question.demos.length} 个知识点，超过建议上限 3 个`);
      }

      allQuestions.push(question);
    }
  }

  const byDemo = new Map();
  for (const question of allQuestions) {
    for (const slug of question.demos) {
      if (!byDemo.has(slug)) byDemo.set(slug, []);
      byDemo.get(slug).push(question);
    }
  }

  const papers = [];
  for (const [slug, list] of byDemo) {
    const demo = demoMap.get(slug);
    const ordered = list
      .slice()
      .sort((a, b) => {
        const aPrimary = a.demoSlug === slug ? 0 : 1;
        const bPrimary = b.demoSlug === slug ? 0 : 1;
        return aPrimary - bPrimary || a.source.localeCompare(b.source);
      });

    if (ordered.length < 5) {
      errors.push(
        `src/questions/${slug}: 该知识点只有 ${ordered.length} 道题目（含其他目录一题多挂过来的题），少于 5 题无法成卷`
      );
      continue;
    }

    papers.push({
      slug,
      name: demo.name,
      topic: (demo.topicSlug && topicTitleBySlug.get(demo.topicSlug)) || '其他',
      category: demo.category,
      path: `/papers/${slug}/`,
      printPath: `/papers/${slug}/print/`,
      count: ordered.length,
      byType: QUESTION_TYPES.reduce((acc, type) => {
        acc[type] = ordered.filter(question => question.type === type).length;
        return acc;
      }, {}),
      introHtml: buildIntro(demo, ordered),
      questions: ordered
    });
  }

  papers.sort((a, b) => a.slug.localeCompare(b.slug));

  for (let a = 0; a < papers.length; a += 1) {
    for (let b = a + 1; b < papers.length; b += 1) {
      const setA = new Set(papers[a].questions.map(question => question.id));
      const setB = new Set(papers[b].questions.map(question => question.id));
      let intersection = 0;
      for (const id of setA) if (setB.has(id)) intersection += 1;
      const union = setA.size + setB.size - intersection;
      const jaccard = union === 0 ? 0 : intersection / union;
      if (jaccard > 0.5) {
        errors.push(
          `试卷 ${papers[a].slug} 与 ${papers[b].slug} 题目重合度 ${(jaccard * 100).toFixed(0)}%，超过 50% 上限，请调整一题多挂`
        );
      }
    }
  }

  return { papers, errors, warnings, questions: allQuestions, byDemo };
}

export function serializePaper(paper) {
  return {
    slug: paper.slug,
    name: paper.name,
    topic: paper.topic,
    category: paper.category,
    introHtml: paper.introHtml.html,
    showIdentity: paper.introHtml.showIdentity,
    questions: paper.questions.map(question => ({
      id: question.id,
      type: question.type,
      difficulty: question.difficulty,
      stemHtml: question.stemHtml,
      figure: question.figure,
      options: question.options,
      answer: question.answer,
      analysisHtml: question.analysisHtml,
      blankWidth: question.blankWidth,
      blankLines: question.blankLines
    }))
  };
}

export function serializeIndex(papers) {
  return {
    papers: papers.map(paper => ({
      slug: paper.slug,
      name: paper.name,
      topic: paper.topic,
      category: paper.category,
      path: paper.path,
      printPath: paper.printPath,
      count: paper.count,
      byType: paper.byType,
      introHtml: paper.introHtml.html,
      showIdentity: paper.introHtml.showIdentity
    }))
  };
}

export { QUESTIONS_DIR, QUESTION_TYPES };