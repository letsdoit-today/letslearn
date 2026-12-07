import fs from 'fs';
import path from 'path';

import { rootDir } from './demo-sources.js';
import { collectPapers, serializePaper, serializeIndex, QUESTIONS_DIR } from './lib/questions.js';

const outputDir = path.join(rootDir, 'src', 'generated', 'questions');

function main() {
  const { papers, errors, warnings } = collectPapers();

  // 题目校验失败不阻断 dev / build：正在编写的题目允许暂时不合法，
  // 校验结果以告警形式输出，发布门禁由 seo:check 承担。
  if (errors.length > 0) {
    console.warn('⚠️  题目校验未通过（已跳过不合法题目/试卷，构建继续）：');
    for (const error of errors) console.warn(`  - ${error}`);
  }

  if (warnings.length > 0) {
    console.warn('题目提示（不阻断构建）：');
    for (const warning of warnings) console.warn(`  - ${warning}`);
  }

  fs.mkdirSync(outputDir, { recursive: true });

  const validFiles = new Set(papers.map(paper => `${paper.slug}.json`));
  for (const name of fs.readdirSync(outputDir)) {
    if (!name.endsWith('.json') || name === 'index.json' || validFiles.has(name)) continue;
    fs.unlinkSync(path.join(outputDir, name));
    console.warn(`  - 已移除失效的试卷产物：${name}`);
  }

  for (const paper of papers) {
    const target = path.join(outputDir, `${paper.slug}.json`);
    fs.writeFileSync(target, `${JSON.stringify(serializePaper(paper), null, 2)}\n`, 'utf-8');
  }

  fs.writeFileSync(
    path.join(outputDir, 'index.json'),
    `${JSON.stringify(serializeIndex(papers), null, 2)}\n`,
    'utf-8'
  );

  const total = papers.reduce((sum, paper) => sum + paper.count, 0);
  console.log(`题目源目录：${path.relative(process.cwd(), QUESTIONS_DIR)}`);
  console.log(
    `生成 ${papers.length} 份试卷，共 ${total} 道题目 → ${path.relative(process.cwd(), outputDir)}`
  );
  for (const paper of papers) {
    console.log(`  - ${paper.slug}: ${paper.count} 题`);
  }
}

main();