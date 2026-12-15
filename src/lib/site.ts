export const siteUrl = 'https://learn.letsdoit.today';
export const siteName = '理科演示平台';

export const categoryLabels: Record<string, string> = {
  math: '数学',
  physics: '物理',
  chemistry: '化学',
  biology: '生物',
  geography: '地理',
};

export const categoryLabel = (category: string): string => categoryLabels[category] ?? '理科';

// 学段顺序即侧栏第一层与首页分节的顺序：新增学段只改这里，避免两个组件各写一份常量后漏掉
export const stageOrder = ['初中', '高中'] as const;