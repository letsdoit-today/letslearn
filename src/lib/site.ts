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