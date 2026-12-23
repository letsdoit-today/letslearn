/**
 * 分子原子模型内核
 *
 * 只提供静态模板与确定性布局：同一实例、同一容器尺寸必然得到同一组分子坐标，
 * 不含任何随时间变化的量，便于参数驱动与端到端断言。
 */

export type ElementId = 'H' | 'O' | 'C';

export type MoleculeId = 'H2' | 'O2' | 'H2O' | 'CO2';

export type ChangeType = 'physical' | 'chemical';

export type LayoutMode = 'tight' | 'normal' | 'loose';

export interface AtomSpec {
  element: ElementId;
  dx: number;
  dy: number;
}

export interface MoleculeSpec {
  id: MoleculeId;
  formula: string;
  name: string;
  atoms: AtomSpec[];
}

export const MOLECULES: Record<MoleculeId, MoleculeSpec> = {
  H2: {
    id: 'H2',
    formula: 'H₂',
    name: '氢分子',
    atoms: [
      { element: 'H', dx: -8, dy: 0 },
      { element: 'H', dx: 8, dy: 0 },
    ],
  },
  O2: {
    id: 'O2',
    formula: 'O₂',
    name: '氧分子',
    atoms: [
      { element: 'O', dx: -9, dy: 0 },
      { element: 'O', dx: 9, dy: 0 },
    ],
  },
  H2O: {
    id: 'H2O',
    formula: 'H₂O',
    name: '水分子',
    atoms: [
      { element: 'O', dx: 0, dy: 4 },
      { element: 'H', dx: -8, dy: -6 },
      { element: 'H', dx: 8, dy: -6 },
    ],
  },
  CO2: {
    id: 'CO2',
    formula: 'CO₂',
    name: '二氧化碳分子',
    atoms: [
      { element: 'C', dx: 0, dy: 0 },
      { element: 'O', dx: -12, dy: 0 },
      { element: 'O', dx: 12, dy: 0 },
    ],
  },
};

export const ATOM_RADII: Record<ElementId, number> = { H: 7, O: 9, C: 8 };

export const ELEMENT_NAMES: Record<ElementId, string> = { H: '氢原子', O: '氧原子', C: '碳原子' };

export interface ParticleSide {
  label: string;
  note: string;
  molecules: MoleculeId[];
  layout: LayoutMode;
}

export interface ParticleInstance {
  id: string;
  label: string;
  type: ChangeType;
  summary: string;
  before: ParticleSide;
  after: ParticleSide;
}

const water = (count: number): MoleculeId[] => Array.from({ length: count }, () => 'H2O' as MoleculeId);
const co2 = (count: number): MoleculeId[] => Array.from({ length: count }, () => 'CO2' as MoleculeId);

export const PARTICLES: ParticleInstance[] = [
  {
    id: 'evaporation',
    label: '水的蒸发',
    type: 'physical',
    summary: '液态水受热变成水蒸气，分子本身没有改变，只是分子间隔变大、排列变得松散。',
    before: { label: '液态水', note: '水分子彼此靠近、排列较紧密', molecules: water(6), layout: 'normal' },
    after: { label: '水蒸气', note: '水分子间隔变大、向四周散开', molecules: water(6), layout: 'loose' },
  },
  {
    id: 'deposition',
    label: '二氧化碳的凝华',
    type: 'physical',
    summary: '气态二氧化碳降温凝华成固态干冰，分子本身没有改变，只是分子间隔变小、排列变得紧密。',
    before: { label: '气态二氧化碳', note: '二氧化碳分子间隔大、向四周散开', molecules: co2(6), layout: 'loose' },
    after: { label: '干冰', note: '二氧化碳分子间隔变小、排列紧密', molecules: co2(6), layout: 'tight' },
  },
  {
    id: 'combustion',
    label: '氢气燃烧',
    type: 'chemical',
    summary: '氢分子与氧分子破裂成原子，氢原子与氧原子重新组合成水分子，原子种类与数目不变。',
    before: {
      label: '氢气和氧气',
      note: '氢分子与氧分子混合',
      molecules: ['H2', 'H2', 'H2', 'H2', 'O2', 'O2'],
      layout: 'loose',
    },
    after: {
      label: '水',
      note: '生成水分子',
      molecules: water(4),
      layout: 'normal',
    },
  },
  {
    id: 'electrolysis',
    label: '水的电解',
    type: 'chemical',
    summary: '水分子破裂成氢原子和氧原子，氢原子两两组合成氢分子、氧原子两两组合成氧分子，原子种类与数目不变。',
    before: {
      label: '水',
      note: '水分子排列',
      molecules: water(4),
      layout: 'normal',
    },
    after: {
      label: '氢气和氧气',
      note: '生成氢分子与氧分子',
      molecules: ['H2', 'H2', 'H2', 'H2', 'O2', 'O2'],
      layout: 'loose',
    },
  },
];

export const DEFAULT_PARTICLE_ID = 'combustion';

export function getParticle(id: string): ParticleInstance {
  return PARTICLES.find((item) => item.id === id) ?? PARTICLES[0];
}

export function getMolecule(id: MoleculeId): MoleculeSpec {
  return MOLECULES[id];
}

export interface PlacedMolecule {
  molecule: MoleculeId;
  x: number;
  y: number;
}

const MOLECULE_GAP: Record<LayoutMode, number> = { tight: 10, normal: 34, loose: 82 };
const MIN_GAP = 6;

export interface Footprint {
  width: number;
  height: number;
}

export function moleculeFootprint(id: MoleculeId): Footprint {
  const spec = MOLECULES[id];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  spec.atoms.forEach((atom) => {
    const r = ATOM_RADII[atom.element];
    minX = Math.min(minX, atom.dx - r);
    maxX = Math.max(maxX, atom.dx + r);
    minY = Math.min(minY, atom.dy - r);
    maxY = Math.max(maxY, atom.dy + r);
  });
  return { width: maxX - minX, height: maxY - minY };
}

export interface MoleculeLayout {
  placed: PlacedMolecule[];
  cellWidth: number;
  cellHeight: number;
  gapX: number;
  gapY: number;
  cols: number;
  rows: number;
}

export function layoutMolecules(
  molecules: MoleculeId[],
  mode: LayoutMode,
  width: number,
  height: number,
): MoleculeLayout {
  const n = molecules.length;
  const footprints = molecules.map((id) => moleculeFootprint(id));
  const cellWidth = footprints.reduce((max, item) => Math.max(max, item.width), 0);
  const cellHeight = footprints.reduce((max, item) => Math.max(max, item.height), 0);

  if (n === 0) {
    return { placed: [], cellWidth, cellHeight, gapX: 0, gapY: 0, cols: 0, rows: 0 };
  }

  const aspect = width / height;
  const cols = Math.min(n, Math.max(1, Math.round(Math.sqrt(n * aspect))));
  const rows = Math.ceil(n / cols);

  let gapX = cols > 1 ? Math.min(MOLECULE_GAP[mode], (width - cols * cellWidth) / (cols - 1)) : 0;
  let gapY = rows > 1 ? Math.min(MOLECULE_GAP[mode], (height - rows * cellHeight) / (rows - 1)) : 0;
  if (cols > 1) gapX = Math.max(gapX, MIN_GAP);
  if (rows > 1) gapY = Math.max(gapY, MIN_GAP);

  const stepX = cellWidth + gapX;
  const stepY = cellHeight + gapY;
  const totalWidth = (cols - 1) * stepX + cellWidth;
  const totalHeight = (rows - 1) * stepY + cellHeight;
  const originX = (width - totalWidth) / 2 + cellWidth / 2;
  const originY = (height - totalHeight) / 2 + cellHeight / 2;

  const placed = molecules.map((molecule, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const rowCount = Math.min(cols, n - row * cols);
    const offsetX = cols > 1 ? ((cols - rowCount) * stepX) / 2 : 0;
    return {
      molecule,
      x: originX + offsetX + (cols > 1 ? col * stepX : 0),
      y: rows > 1 ? originY + row * stepY : originY,
    };
  });

  return { placed, cellWidth, cellHeight, gapX, gapY, cols, rows };
}

export function moleculeCounts(molecules: MoleculeId[]): Record<MoleculeId, number> {
  const counts: Record<MoleculeId, number> = { H2: 0, O2: 0, H2O: 0, CO2: 0 };
  molecules.forEach((id) => {
    counts[id] += 1;
  });
  return counts;
}

export function atomCounts(molecules: MoleculeId[]): Record<ElementId, number> {
  const counts: Record<ElementId, number> = { H: 0, O: 0, C: 0 };
  molecules.forEach((id) => {
    MOLECULES[id].atoms.forEach((atom) => {
      counts[atom.element] += 1;
    });
  });
  return counts;
}

export interface ParticleStats {
  beforeAtoms: Record<ElementId, number>;
  afterAtoms: Record<ElementId, number>;
  beforeMolecules: number;
  afterMolecules: number;
  beforeTotalAtoms: number;
  afterTotalAtoms: number;
  atomConserved: boolean;
  moleculeChanged: boolean;
}

export function computeParticleStats(instance: ParticleInstance): ParticleStats {
  const beforeAtoms = atomCounts(instance.before.molecules);
  const afterAtoms = atomCounts(instance.after.molecules);
  const beforeCounts = moleculeCounts(instance.before.molecules);
  const afterCounts = moleculeCounts(instance.after.molecules);

  const atomConserved =
    beforeAtoms.H === afterAtoms.H && beforeAtoms.O === afterAtoms.O && beforeAtoms.C === afterAtoms.C;
  const moleculeChanged =
    beforeCounts.H2 !== afterCounts.H2 ||
    beforeCounts.O2 !== afterCounts.O2 ||
    beforeCounts.H2O !== afterCounts.H2O ||
    beforeCounts.CO2 !== afterCounts.CO2;

  return {
    beforeAtoms,
    afterAtoms,
    beforeMolecules: instance.before.molecules.length,
    afterMolecules: instance.after.molecules.length,
    beforeTotalAtoms: beforeAtoms.H + beforeAtoms.O + beforeAtoms.C,
    afterTotalAtoms: afterAtoms.H + afterAtoms.O + afterAtoms.C,
    atomConserved,
    moleculeChanged,
  };
}

export interface ParticlePreset {
  id: string;
  label: string;
  instanceId: string;
}

export const PARTICLE_PRESETS: ParticlePreset[] = [
  { id: 'evaporation', label: '水的蒸发', instanceId: 'evaporation' },
  { id: 'deposition', label: '二氧化碳的凝华', instanceId: 'deposition' },
  { id: 'combustion', label: '氢气燃烧', instanceId: 'combustion' },
  { id: 'electrolysis', label: '水的电解', instanceId: 'electrolysis' },
];

export const CHANGE_TYPE_LABELS: Record<ChangeType, string> = {
  physical: '物理变化',
  chemical: '化学变化',
};

export const GAP_LABELS: Record<LayoutMode, string> = {
  tight: '间隔小',
  normal: '间隔中等',
  loose: '间隔大',
};