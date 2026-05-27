import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Network,
  Table2,
  Bell,
  AlertTriangle,
  ChevronDown,
  X,
  Plus,
  GitCompareArrows,
  ArrowUpDown,
  Link2,
  BarChart3,
} from 'lucide-react';

// ------------------------------------------------------------------
// Types
// ------------------------------------------------------------------

type TabId = 'heatmap' | 'spatial' | 'table' | 'alerts';
type Severity = 'critical' | 'high' | 'medium' | 'low';

interface CaseData {
  id: string;
  title: string;
  numbers: number;
  calls: number;
  agents: number;
  results: number;
  status: string;
  statusColor: string;
}

interface CorrelationAlert {
  id: number;
  type: 'new' | 'threshold' | 'pattern';
  title: string;
  detail: string;
  meta: string;
  severity: Severity;
  caseA?: string;
  caseB?: string;
  score?: number;
  sharedNumbers?: string[];
}

// ------------------------------------------------------------------
// Mock Data
// ------------------------------------------------------------------

const CASES: CaseData[] = [
  { id: 'CDR-1024', title: 'الشامية — توزيع المخدرات', numbers: 156, calls: 2847, agents: 18, results: 126, status: 'قيد التحليل', statusColor: '#3B82F6' },
  { id: 'CDR-1025', title: 'الدغارة — شبكة اتصال', numbers: 203, calls: 4123, agents: 24, results: 312, status: 'حرج', statusColor: '#EF4444' },
  { id: 'CDR-1026', title: 'آسياسيل — اختراق بيانات', numbers: 89, calls: 1456, agents: 12, results: 89, status: 'محلول', statusColor: '#06B6D4' },
];

// 3x3 correlation matrix (Shamiya, Daghara, Asiacell)
const CORRELATION_MATRIX: number[][] = [
  [1.0, 0.15, 0.0],
  [0.15, 1.0, 0.72],
  [0.0, 0.72, 1.0],
];

const SHARED_NUMBERS: Record<string, string[]> = {
  'CDR-1024-CDR-1025': ['7826963756'],
  'CDR-1025-CDR-1026': [
    '7807291869', '7870828865', '7803596157', '7864758367', '7827793650',
    '7830361677', '7815055590', '7826123456', '7830987654', '7845123789',
    '7856098723', '7867451298', '7878345671', '7889012345', '7890765432',
    '7801234567', '7812345678', '7823456789', '7834567890', '7845678901',
    '7856789012', '7867890123', '7878901234', '7889012346', '7890123457',
    '7801234568', '7812345679', '7823456790', '7834567891', '7845678902',
  ],
  'CDR-1024-CDR-1026': [],
};

const CROSS_CASE_ALERTS: CorrelationAlert[] = [
  {
    id: 1,
    type: 'new',
    title: 'تداخل جديد: CDR-1025 ↔ CDR-1026',
    detail: 'درجة التشابه: 0.72 · 30 رقم مشترك · 156 مكالمة متقاطعة',
    meta: 'الوكيل #156 · 10:42 AM',
    severity: 'high',
    caseA: 'CDR-1025',
    caseB: 'CDR-1026',
    score: 0.72,
    sharedNumbers: SHARED_NUMBERS['CDR-1025-CDR-1026'],
  },
  {
    id: 2,
    type: 'threshold',
    title: 'تداخل مكتشف: CDR-1024 ↔ CDR-1025',
    detail: 'درجة التشابه: 0.15 · 1 رقم مشترك · 47 مكالمة متقاطعة',
    meta: 'الوكيل #42 · 10:38 AM',
    severity: 'critical',
    caseA: 'CDR-1024',
    caseB: 'CDR-1025',
    score: 0.15,
    sharedNumbers: SHARED_NUMBERS['CDR-1024-CDR-1025'],
  },
  {
    id: 3,
    type: 'pattern',
    title: 'لا يوجد تداخل: CDR-1024 ↔ CDR-1026',
    detail: 'درجة التشابه: 0.00 · 0 أرقام مشتركة',
    meta: 'الوكيل #87 · 09:45 AM',
    severity: 'low',
    caseA: 'CDR-1024',
    caseB: 'CDR-1026',
    score: 0,
    sharedNumbers: [],
  },
  {
    id: 4,
    type: 'new',
    title: 'رقم محظور مشترك',
    detail: 'الرقم 7826963756 ظهر في قضيتي الشامية والدغارة',
    meta: 'الوكيل #42 · 09:30 AM',
    severity: 'critical',
    caseA: 'CDR-1024',
    caseB: 'CDR-1025',
    score: 1.0,
    sharedNumbers: ['7826963756'],
  },
];

const TABS: { id: TabId; label: string; icon: typeof Flame }[] = [
  { id: 'heatmap', label: 'خريطة الحرارة', icon: Flame },
  { id: 'spatial', label: 'الرسم المكاني', icon: Network },
  { id: 'table', label: 'جدول المقارنة', icon: Table2 },
  { id: 'alerts', label: 'التنبيهات', icon: Bell },
];

const easeEnter = [0, 0, 0.2, 1] as [number, number, number, number];
const easeSmooth = [0.4, 0, 0.2, 1] as [number, number, number, number];

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function getHeatColor(value: number): string {
  if (value === 0) return '#0D1420';
  if (value < 0.2) return 'rgba(6, 182, 212, 0.15)';
  if (value < 0.5) return 'rgba(6, 182, 212, 0.3)';
  if (value < 0.8) return 'rgba(59, 130, 246, 0.5)';
  return 'rgba(59, 130, 246, 0.85)';
}

function getSeverityColor(s: Severity): string {
  switch (s) {
    case 'critical': return '#EF4444';
    case 'high': return '#F59E0B';
    case 'medium': return '#3B82F6';
    case 'low': return '#06B6D4';
  }
}

// ------------------------------------------------------------------
// Header
// ------------------------------------------------------------------

function PageHeader() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: easeEnter }}
      className="flex items-center justify-between px-6 h-16 shrink-0"
      style={{ background: '#0A111D', borderBottom: '1px solid #1A2840' }}
    >
      <div>
        <h1 className="font-display text-xl font-semibold" style={{ color: '#F8FAFC' }}>محرك التحليل المتقاطع</h1>
        <p className="font-body text-xs" style={{ color: '#475569' }}>Cross-Case Correlation Engine</p>
      </div>
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-2 h-10 px-4 rounded-lg text-sm"
          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
        >
          <GitCompareArrows className="w-4 h-4" />
          <span className="font-body text-xs">3 قضايا مختارة</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </div>
        <button
          className="flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200"
          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
        >
          <Plus className="w-4 h-4" />
          <span className="font-body text-xs">إضافة قضية</span>
        </button>
        <button
          className="flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:brightness-110"
          style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
        >
          <BarChart3 className="w-4 h-4" />
          <span className="font-body text-xs">تحليل</span>
        </button>
      </div>
    </motion.div>
  );
}

// ==================== Tab 1: Heatmap ====================

function HeatmapTab() {
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);

  const caseIds = CASES.map((c) => c.id);

  const getCellData = (row: number, col: number) => {
    if (row === col) return null;
    const score = CORRELATION_MATRIX[row][col];
    const keyA = caseIds[row];
    const keyB = caseIds[col];
    const shared = SHARED_NUMBERS[`${keyA}-${keyB}`] || SHARED_NUMBERS[`${keyB}-${keyA}`] || [];
    return { score, sharedCount: shared.length, shared };
  };

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="max-w-4xl mx-auto">
        <h2 className="font-display text-lg font-semibold mb-6" style={{ color: '#F8FAFC' }}>
          مصفوفة الارتباط
        </h2>

        {/* Column headers */}
        <div className="flex mb-2">
          <div className="w-28 shrink-0" />
          {caseIds.map((id, i) => (
            <div key={id} className="flex-1 text-center px-1">
              <span className="font-mono text-xs block" style={{ color: '#3B82F6' }}>{id}</span>
              <span className="font-body text-[10px] block truncate" style={{ color: '#475569' }}>
                {CASES[i].title.split(' — ')[0]}
              </span>
            </div>
          ))}
        </div>

        {/* Matrix grid */}
        <div className="space-y-1">
          {CORRELATION_MATRIX.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-center gap-1">
              {/* Row label */}
              <div className="w-28 shrink-0 text-right pr-4">
                <span className="font-mono text-xs block" style={{ color: '#3B82F6' }}>{caseIds[rowIdx]}</span>
                <span className="font-body text-[10px] block truncate" style={{ color: '#475569' }}>
                  {CASES[rowIdx].title.split(' — ')[0]}
                </span>
              </div>

              {/* Cells */}
              {row.map((value, colIdx) => {
                const isDiagonal = rowIdx === colIdx;
                const isSelected = selectedCell?.row === rowIdx && selectedCell?.col === colIdx;
                const cellData = getCellData(rowIdx, colIdx);

                return (
                  <motion.button
                    key={colIdx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: rowIdx * 0.05 + colIdx * 0.02 }}
                    onClick={() => !isDiagonal && setSelectedCell({ row: rowIdx, col: colIdx })}
                    className="flex-1 h-20 rounded flex items-center justify-center transition-all duration-200 relative"
                    disabled={isDiagonal}
                    style={{
                      background: isDiagonal ? '#0D1420' : getHeatColor(value),
                      border: isSelected ? '2px solid #F59E0B' : '1px solid #1A2840',
                      boxShadow: isSelected ? '0 0 12px rgba(245, 158, 11, 0.3)' : 'none',
                      cursor: isDiagonal ? 'default' : 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      if (!isDiagonal) (e.currentTarget as HTMLElement).style.borderColor = '#243A5C';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) (e.currentTarget as HTMLElement).style.borderColor = '#1A2840';
                    }}
                    title={cellData ? `${caseIds[rowIdx]} ↔ ${caseIds[colIdx]}: ${cellData.score.toFixed(2)} — ${cellData.sharedCount} رقم مشترك` : ''}
                  >
                    {isDiagonal ? (
                      <span style={{ color: '#475569' }}>—</span>
                    ) : (
                      <span
                        className="font-display text-lg font-bold"
                        style={{ color: value > 0.5 ? '#F8FAFC' : '#94A3B8' }}
                      >
                        {value.toFixed(2)}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-6 justify-center">
          <span className="font-body text-xs" style={{ color: '#475569' }}>منخفض</span>
          <div className="flex gap-0.5">
            {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
              <div key={v} className="w-8 h-3 rounded-sm" style={{ background: getHeatColor(v) }} />
            ))}
          </div>
          <span className="font-body text-xs" style={{ color: '#475569' }}>مرتفع</span>
        </div>

        {/* Detail panel */}
        <AnimatePresence>
          {selectedCell && (() => {
            const data = getCellData(selectedCell.row, selectedCell.col);
            if (!data) return null;
            return (
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 40, opacity: 0 }}
                transition={{ duration: 0.3, ease: easeEnter }}
                className="mt-6 rounded-xl p-5"
                style={{ background: '#0A111D', border: '2px solid #F59E0B' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-body text-sm font-semibold" style={{ color: '#F8FAFC' }}>
                    تفاصيل التداخل: {caseIds[selectedCell.row]} ↔ {caseIds[selectedCell.col]}
                  </h3>
                  <button
                    onClick={() => setSelectedCell(null)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-[#121C2B]"
                  >
                    <X className="w-4 h-4" style={{ color: '#94A3B8' }} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-6">
                  {/* Score */}
                  <div>
                    <span
                      className="font-display text-5xl font-bold block"
                      style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                    >
                      {data.score.toFixed(2)}
                    </span>
                    <div className="mt-3 space-y-1">
                      <p className="font-body text-xs" style={{ color: '#94A3B8' }}>أرقام مشتركة: {data.sharedCount}</p>
                      <p className="font-body text-xs" style={{ color: '#94A3B8' }}>مكالمات متقاطعة: {Math.floor(data.score * 200)}</p>
                      <p className="font-body text-xs" style={{ color: '#94A3B8' }}>وكلاء مشتركون: {Math.floor(data.score * 10)}</p>
                    </div>
                  </div>
                  {/* Shared numbers */}
                  <div>
                    <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>الأرقام المشتركة ({data.sharedCount})</h4>
                    <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                      {data.shared.length > 0 ? data.shared.map((num) => (
                        <span
                          key={num}
                          className="font-mono text-xs px-2 py-0.5 rounded"
                          style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06B6D4' }}
                        >
                          {num}
                        </span>
                      )) : (
                        <span className="font-body text-xs" style={{ color: '#475569' }}>لا توجد أرقام مشتركة</span>
                      )}
                    </div>
                  </div>
                  {/* Actions */}
                  <div>
                    <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>إجراءات مقترحة</h4>
                    <div className="space-y-2">
                      <button
                        className="w-full h-9 rounded-lg text-xs font-medium transition-all hover:brightness-110"
                        style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
                      >
                        دمج التحليل
                      </button>
                      <button
                        className="w-full h-9 rounded-lg text-xs font-medium transition-all"
                        style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                      >
                        إنشاء رابط
                      </button>
                      <button
                        className="w-full h-9 rounded-lg text-xs font-medium transition-all"
                        style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                      >
                        تصدير المقارنة
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ==================== Tab 2: Spatial Graph ====================

function SpatialTab() {
  // Simplified SVG-based spatial visualization instead of full WebGL
  const nodes = [
    { id: 'CDR-1024', label: 'الشامية', x: 150, y: 200, r: 35, color: '#3B82F6', calls: 2847 },
    { id: 'CDR-1025', label: 'الدغارة', x: 400, y: 150, r: 42, color: '#06B6D4', calls: 4123 },
    { id: 'CDR-1026', label: 'آسياسيل', x: 650, y: 200, r: 28, color: '#F59E0B', calls: 1456 },
  ];

  const links = [
    { source: 0, target: 1, score: 0.15, label: '1 رقم' },
    { source: 1, target: 2, score: 0.72, label: '30 رقم' },
    { source: 0, target: 2, score: 0, label: '0' },
  ];

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="max-w-4xl mx-auto">
        <h2 className="font-display text-lg font-semibold mb-4" style={{ color: '#F8FAFC' }}>
          الرسم المكاني للقضايا
        </h2>
        <div
          className="rounded-xl overflow-hidden relative"
          style={{ background: '#050B14', border: '1px solid #1A2840' }}
        >
          <svg viewBox="0 0 800 400" className="w-full" style={{ maxHeight: 500 }}>
            {/* Grid */}
            <defs>
              <pattern id="spatialGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="0.5" fill="#1A2840" opacity="0.3" />
              </pattern>
            </defs>
            <rect width="800" height="400" fill="url(#spatialGrid)" />

            {/* Links */}
            {links.map((link, i) => {
              if (link.score === 0) return null;
              const n1 = nodes[link.source];
              const n2 = nodes[link.target];
              const strokeWidth = Math.max(1, link.score * 6);
              return (
                <g key={i}>
                  <line
                    x1={n1.x} y1={n1.y}
                    x2={n2.x} y2={n2.y}
                    stroke={link.score > 0.5 ? '#3B82F6' : '#06B6D4'}
                    strokeWidth={strokeWidth}
                    opacity={0.3 + link.score * 0.5}
                    strokeLinecap="round"
                  />
                  {/* Label on line */}
                  <rect
                    x={(n1.x + n2.x) / 2 - 25}
                    y={(n1.y + n2.y) / 2 - 10}
                    width="50"
                    height="20"
                    rx="4"
                    fill="#0A111D"
                    stroke="#1A2840"
                  />
                  <text
                    x={(n1.x + n2.x) / 2}
                    y={(n1.y + n2.y) / 2 + 4}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {link.label}
                  </text>
                </g>
              );
            })}

            {/* Nodes */}
            {nodes.map((node, i) => (
              <g key={node.id}>
                {/* Glow */}
                <circle cx={node.x} cy={node.y} r={node.r + 10} fill={node.color} opacity="0.1">
                  <animate attributeName="r" values={`${node.r + 8};${node.r + 14};${node.r + 8}`} dur="3s" repeatCount="indefinite" />
                </circle>
                {/* Circle */}
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill="#0A111D"
                  stroke={node.color}
                  strokeWidth="2"
                  initial={{ r: 0 }}
                  animate={{ r: node.r }}
                  transition={{ duration: 0.4, delay: i * 0.1, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] }}
                />
                {/* Label */}
                <text
                  x={node.x}
                  y={node.y + 6}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="13"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="600"
                >
                  {node.label}
                </text>
                {/* Case ID below */}
                <text
                  x={node.x}
                  y={node.y + node.r + 18}
                  textAnchor="middle"
                  fill={node.color}
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.id}
                </text>
              </g>
            ))}

            {/* Score labels on nodes */}
            {nodes.map((node) => (
              <text
                key={`score-${node.id}`}
                x={node.x}
                y={node.y - node.r - 10}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.calls.toLocaleString()} مكالمة
              </text>
            ))}
          </svg>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          {[
            { label: 'الشامية ↔ الدغارة', value: '1 رقم', desc: '7826963756 — العقدة المركزية', color: '#EF4444' },
            { label: 'الدغارة ↔ آسياسيل', value: '30 رقم', desc: 'ارتباط قوي بين القضيتين', color: '#3B82F6' },
            { label: 'الشامية ↔ آسياسيل', value: '0', desc: 'لا يوجد تداخل', color: '#475569' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-4"
              style={{ background: '#0D1420', border: '1px solid #1A2840' }}
            >
              <span className="font-body text-xs block mb-1" style={{ color: '#475569' }}>{stat.label}</span>
              <span className="font-display text-xl font-bold block mb-1" style={{ color: stat.color }}>{stat.value}</span>
              <span className="font-body text-xs" style={{ color: '#94A3B8' }}>{stat.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== Tab 3: Comparison Table ====================

function TableTab() {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    if (!sortCol) return CASES;
    const sortedCases = [...CASES].sort((a, b) => {
      const aVal = (a as any)[sortCol];
      const bVal = (b as any)[sortCol];
      if (typeof aVal === 'number') return sortAsc ? aVal - bVal : bVal - aVal;
      return sortAsc ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
    });
    return sortedCases;
  }, [sortCol, sortAsc]);

  const toggleSort = (col: string) => {
    if (sortCol === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  const cols = [
    { key: 'id', label: 'القضية' },
    { key: 'numbers', label: 'الأرقام' },
    { key: 'calls', label: 'المكالمات' },
    { key: 'agents', label: 'الوكلاء' },
    { key: 'results', label: 'النتائج' },
    { key: 'status', label: 'الحالة' },
    { key: 'overlap', label: 'تداخل مع' },
  ];

  const getOverlap = (caseId: string) => {
    if (caseId === 'CDR-1024') return { id: 'CDR-1025', score: 0.15 };
    if (caseId === 'CDR-1025') return { id: 'CDR-1026', score: 0.72 };
    if (caseId === 'CDR-1026') return { id: 'CDR-1025', score: 0.72 };
    return null;
  };

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="rounded-xl overflow-hidden" style={{ background: '#0D1420', border: '1px solid #1A2840' }}>
        <table className="w-full">
          <thead>
            <tr style={{ background: '#0A111D', borderBottom: '2px solid #1A2840' }}>
              {cols.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.key !== 'overlap' && toggleSort(col.key)}
                  className={`px-4 py-3 text-right font-body text-[11px] font-semibold uppercase tracking-wider ${col.key !== 'overlap' ? 'cursor-pointer' : ''}`}
                  style={{ color: '#475569' }}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortCol === col.key && (
                      <ArrowUpDown className="w-3 h-3" style={{ color: '#3B82F6' }} />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {sorted.map((c, i) => {
                const overlap = getOverlap(c.id);
                return (
                  <motion.tr
                    key={c.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.04, ease: easeEnter }}
                    className="transition-colors duration-200 hover:bg-[#121C2B]"
                    style={{ borderBottom: '1px solid #1A2840' }}
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm" style={{ color: '#3B82F6' }}>{c.id}</span>
                      <span className="font-body text-xs block" style={{ color: '#475569' }}>{c.title}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>{c.numbers}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>{c.calls.toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>{c.agents}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>{c.results}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-0.5 rounded-md text-xs font-medium"
                        style={{ background: `${c.statusColor}15`, color: c.statusColor }}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {overlap ? (
                        <span className="font-mono text-xs" style={{ color: '#06B6D4' }}>
                          {overlap.id} ({overlap.score.toFixed(2)})
                        </span>
                      ) : (
                        <span style={{ color: '#475569' }}>—</span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== Tab 4: Alerts ====================

function AlertsTab() {
  const [selectedAlert, setSelectedAlert] = useState<CorrelationAlert | null>(CROSS_CASE_ALERTS[0]);

  const typeIcons: Record<string, typeof Link2> = {
    new: Link2,
    threshold: AlertTriangle,
    pattern: BarChart3,
  };

  const typeLabels: Record<string, string> = {
    new: 'جديد',
    threshold: 'تنبيه',
    pattern: 'نمط',
  };

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="flex gap-6 h-full">
        {/* Alert feed */}
        <div className="flex-1 max-w-2xl">
          <h2 className="font-display text-lg font-semibold mb-4" style={{ color: '#F8FAFC' }}>
            تنبيهات الارتباط
          </h2>
          <div className="space-y-2">
            <AnimatePresence>
              {CROSS_CASE_ALERTS.map((alert, i) => {
                const Icon = typeIcons[alert.type] || Link2;
                return (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: i * 0.04, ease: easeEnter }}
                    onClick={() => setSelectedAlert(alert)}
                    className="rounded-xl p-4 cursor-pointer transition-all duration-200"
                    style={{
                      background: selectedAlert?.id === alert.id ? '#121C2B' : '#0D1420',
                      border: selectedAlert?.id === alert.id
                        ? '1px solid #243A5C'
                        : '1px solid #1A2840',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: `${getSeverityColor(alert.severity)}15` }}
                      >
                        <Icon className="w-4 h-4" style={{ color: getSeverityColor(alert.severity) }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="font-body text-xs font-medium px-1.5 py-0.5 rounded"
                            style={{ background: `${getSeverityColor(alert.severity)}15`, color: getSeverityColor(alert.severity) }}
                          >
                            {typeLabels[alert.type]}
                          </span>
                          <h4 className="font-body text-sm font-semibold truncate" style={{ color: '#F8FAFC' }}>{alert.title}</h4>
                        </div>
                        <p className="font-body text-xs mb-1" style={{ color: '#94A3B8' }}>{alert.detail}</p>
                        <p className="font-body text-xs" style={{ color: '#475569' }}>{alert.meta}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Detail panel */}
        <div className="w-96 shrink-0">
          <AnimatePresence mode="wait">
            {selectedAlert && (
              <motion.div
                key={selectedAlert.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="rounded-xl p-5 sticky top-0"
                style={{ background: '#0D1420', border: '1px solid #1A2840' }}
              >
                <h3 className="font-body text-sm font-semibold mb-4" style={{ color: '#F8FAFC' }}>تفاصيل التنبيه</h3>
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between">
                    <span className="font-body text-xs" style={{ color: '#475569' }}>النوع</span>
                    <span className="font-body text-xs font-medium" style={{ color: '#F8FAFC' }}>
                      {typeLabels[selectedAlert.type]}
                    </span>
                  </div>
                  {selectedAlert.caseA && (
                    <div className="flex justify-between">
                      <span className="font-body text-xs" style={{ color: '#475569' }}>القضايا</span>
                      <span className="font-mono text-xs" style={{ color: '#3B82F6' }}>
                        {selectedAlert.caseA} ↔ {selectedAlert.caseB}
                      </span>
                    </div>
                  )}
                  {selectedAlert.score !== undefined && (
                    <div className="flex justify-between">
                      <span className="font-body text-xs" style={{ color: '#475569' }}>درجة التشابه</span>
                      <span
                        className="font-display text-sm font-bold"
                        style={{ color: selectedAlert.score > 0.5 ? '#3B82F6' : '#94A3B8' }}
                      >
                        {selectedAlert.score.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {selectedAlert.severity && (
                    <div className="flex justify-between">
                      <span className="font-body text-xs" style={{ color: '#475569' }}>الخطورة</span>
                      <span
                        className="font-body text-xs font-medium"
                        style={{ color: getSeverityColor(selectedAlert.severity) }}
                      >
                        {selectedAlert.severity === 'critical' ? 'حرج' : selectedAlert.severity === 'high' ? 'مرتفع' : selectedAlert.severity === 'medium' ? 'متوسط' : 'منخفض'}
                      </span>
                    </div>
                  )}
                </div>

                {selectedAlert.sharedNumbers && selectedAlert.sharedNumbers.length > 0 && (
                  <div className="pt-3 mb-4" style={{ borderTop: '1px solid #1A2840' }}>
                    <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>
                      الأرقام المشتركة ({selectedAlert.sharedNumbers.length})
                    </h4>
                    <div className="flex flex-wrap gap-1 max-h-40 overflow-y-auto">
                      {selectedAlert.sharedNumbers.map((num) => (
                        <span
                          key={num}
                          className="font-mono text-xs px-2 py-0.5 rounded"
                          style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06B6D4' }}
                        >
                          {num}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 space-y-2" style={{ borderTop: '1px solid #1A2840' }}>
                  <button
                    className="w-full h-9 rounded-lg text-xs font-medium transition-all hover:brightness-110"
                    style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
                  >
                    فتح التحليل المشترك
                  </button>
                  <div className="flex gap-2">
                    <button
                      className="flex-1 h-9 rounded-lg text-xs font-medium transition-all"
                      style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                    >
                      تجاهل
                    </button>
                    <button
                      className="flex-1 h-9 rounded-lg text-xs font-medium transition-all"
                      style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                    >
                      أولوية
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Main CrossCase Page
// ------------------------------------------------------------------

export default function CrossCase() {
  const [activeTab, setActiveTab] = useState<TabId>('heatmap');

  return (
    <div className="h-full flex flex-col" dir="rtl" style={{ background: '#050B14' }}>
      <PageHeader />

      {/* Tab Bar */}
      <div
        className="flex items-center shrink-0 h-12 px-6 relative"
        style={{ background: '#0A111D', borderBottom: '1px solid #1A2840' }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex items-center gap-2 h-12 px-5 text-sm font-medium transition-colors duration-200"
              style={{ color: isActive ? '#F8FAFC' : '#475569' }}
              onMouseEnter={(e) => {
                if (!isActive) (e.currentTarget as HTMLElement).style.color = '#94A3B8';
              }}
              onMouseLeave={(e) => {
                if (!isActive) (e.currentTarget as HTMLElement).style.color = '#475569';
              }}
            >
              <Icon className="w-4 h-4" />
              <span className="font-body text-[13px]">{tab.label}</span>
              {isActive && (
                <motion.div
                  layoutId="crossCaseActiveTab"
                  className="absolute bottom-0 left-5 right-5 h-0.5"
                  style={{ background: 'linear-gradient(to right, #3B82F6, #06B6D4)' }}
                  transition={{ duration: 0.2, ease: easeSmooth }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: easeSmooth }}
            className="h-full"
          >
            {activeTab === 'heatmap' && <HeatmapTab />}
            {activeTab === 'spatial' && <SpatialTab />}
            {activeTab === 'table' && <TableTab />}
            {activeTab === 'alerts' && <AlertsTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
