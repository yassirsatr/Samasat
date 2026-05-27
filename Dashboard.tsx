import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FolderOpen,
  Users,
  AlertTriangle,
  GitCompareArrows,
  TrendingUp,
  Upload,
  Eye,
  Play,
  Plus,
} from 'lucide-react';
import { AgentSwarm } from '../components/AgentSwarm';
import { CommandBar } from '../components/CommandBar';

// ---- Animations ----
const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0, 0, 0.2, 1] as [number, number, number, number] },
  },
};

const cardEntrance = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: [0, 0, 0.2, 1] as [number, number, number, number] },
  },
};

// ---- Mock Data ----
const kpis = [
  { label: 'القضايا النشطة', value: 12, delta: '+3', icon: FolderOpen, positive: true },
  { label: 'الوكلاء النشطون', value: '299/300', delta: '+1', icon: Users, positive: true },
  { label: 'التنبيهات الحرجة', value: 7, delta: '-2', icon: AlertTriangle, positive: true },
  { label: 'روابط القضايا', value: 42, delta: '+8', icon: GitCompareArrows, positive: true },
];

const caseCards = [
  {
    id: 'CDR-2025-0130',
    title: 'قضية الشامية',
    files: 11,
    records: 1550,
    status: 'pending' as const,
    progress: 42,
    results: 126,
    agents: 18,
  },
  {
    id: 'CDR-2025-0206',
    title: 'قضية الدغارة',
    files: 20,
    records: 16730,
    status: 'critical' as const,
    progress: 78,
    results: 312,
    agents: 24,
  },
  {
    id: 'CDR-2025-0602',
    title: 'قضية الحلة',
    files: 9,
    records: 333,
    status: 'solved' as const,
    progress: 100,
    results: 89,
    agents: 12,
  },
  {
    id: 'IMEI-7826963756',
    title: 'رقم مشترك مكتشف',
    subtitle: '7826963756 — نفس IMEI — ربط 3 قضايا',
    status: 'critical' as const,
    progress: 65,
    results: 156,
    agents: 31,
  },
];

const timelineEvents = [
  { time: '03:30', text: 'بداية السطو المسلح في دار أحمد' },
  { time: '04:17', text: 'مكالمة واردة لـ 7803596157' },
  { time: '04:32', text: 'مكالمة صادرة من 7807291869' },
  { time: '05:42', text: 'رقم 7826963756 يظهر في الدغارة' },
  { time: '05:51', text: 'نفس الرقم يظهر في الشامية' },
];

const alerts = [
  { severity: 'critical' as const, agent: 42, text: 'اكتشف نمط مكالمات متكرر غير طبيعي في القضية CDR-2025-0130', context: 'رقم 0555-XXX-124', time: '10:42 AM · اليوم' },
  { severity: 'medium' as const, agent: 128, text: 'ارتباط جديد بين رقمي 0555-XXX-123 و 0566-XXX-789', context: 'قضية CDR-2025-0206', time: '10:15 AM · اليوم' },
  { severity: 'low' as const, agent: 0, text: 'تحديث نتائج القضية CDR-2025-0602 — 24 نتيجة جديدة متاحة', context: '', time: '09:48 AM · اليوم' },
  { severity: 'critical' as const, agent: 87, text: 'محاولة اتصال من رقم محظور في CDR-2025-0130', context: 'رقم 0780-XXX-456', time: '09:30 AM · اليوم' },
  { severity: 'medium' as const, agent: 0, text: '3 وكلاء بحاجة لمراجعة يدوية — القضية CDR-2025-0602', context: '', time: '08:55 AM · اليوم' },
];

// ---- Helpers ----
const statusConfig = {
  pending: { color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)', label: 'معلق' },
  solved: { color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.1)', label: 'مكتمل' },
  critical: { color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)', label: 'حرج' },
};

const severityConfig = {
  critical: { color: '#EF4444', label: 'حرج' },
  medium: { color: '#F59E0B', label: 'متوسط' },
  low: { color: '#3B82F6', label: 'منخفض' },
};

// ---- Components ----

function KpiCard({ kpi, index }: { kpi: typeof kpis[0]; index: number }) {
  const Icon = kpi.icon;
  return (
    <motion.div
      variants={fadeUp}
      className="relative rounded-xl p-5 overflow-hidden transition-all duration-200 hover:border-[#243A5C]"
      style={{
        background: '#0D1420',
        border: '1px solid #1A2840',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="font-body text-xs font-medium tracking-wider" style={{ color: '#475569' }}>
          {kpi.label}
        </span>
        <Icon className="w-5 h-5" style={{ color: '#475569' }} />
      </div>
      <motion.div
        className="font-display text-[32px] font-bold leading-none mb-2"
        style={{
          background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 + index * 0.08, duration: 0.5 }}
      >
        {kpi.value}
      </motion.div>
      <div className="flex items-center gap-1">
        <TrendingUp className="w-3.5 h-3.5" style={{ color: '#10B981' }} />
        <span className="font-body text-xs font-medium" style={{ color: '#10B981' }}>
          {kpi.delta}
        </span>
      </div>
    </motion.div>
  );
}

function CaseCard({ c, index }: { c: typeof caseCards[0]; index: number }) {
  const status = statusConfig[c.status];
  const [isHovered, setIsHovered] = useState(false);
  const [progressWidth, setProgressWidth] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setProgressWidth(c.progress), 300 + index * 100);
    return () => clearTimeout(timer);
  }, [c.progress, index]);

  return (
    <motion.div
      variants={cardEntrance}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="rounded-xl p-5 transition-all duration-200"
      style={{
        background: '#0D1420',
        border: '1px solid',
        borderColor: isHovered ? '#243A5C' : '#1A2840',
        boxShadow: isHovered
          ? '0 8px 32px rgba(0, 0, 0, 0.4)'
          : '0 4px 24px rgba(0, 0, 0, 0.3)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[13px] font-medium" style={{ color: '#3B82F6' }}>
          {c.id}
        </span>
        <span
          className="font-mono text-[11px] font-medium px-2.5 py-1 rounded-md"
          style={{
            background: status.bg,
            color: status.color,
          }}
        >
          {status.label}
        </span>
      </div>

      {/* Title */}
      <h3 className="font-body text-base font-medium text-text-primary mb-1">
        {c.title}
      </h3>
      {'subtitle' in c && c.subtitle && (
        <p className="font-body text-[13px] mb-3" style={{ color: '#94A3B8' }}>
          {c.subtitle}
        </p>
      )}
      {'files' in c && c.files !== undefined && c.records !== undefined && (
        <p className="font-body text-[13px] mb-3" style={{ color: '#94A3B8' }}>
          {c.files} ملف — {c.records.toLocaleString()} سجل
        </p>
      )}

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex-1 h-1.5 rounded-full overflow-hidden mr-3" style={{ background: '#121C2B' }}>
            <motion.div
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #3B82F6, #06B6D4)',
                width: `${progressWidth}%`,
              }}
              initial={{ width: 0 }}
              animate={{ width: `${progressWidth}%` }}
              transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] }}
            />
          </div>
          <span className="font-mono text-[13px] flex-shrink-0" style={{ color: '#94A3B8' }}>
            {c.progress}%
          </span>
        </div>
      </div>

      {/* Stats */}
      <p className="font-body text-[13px] mb-4" style={{ color: '#475569' }}>
        {c.results} نتيجة استدلالية · {c.agents} وكيل
      </p>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-body text-xs font-medium transition-all duration-200"
          style={{
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            color: '#3B82F6',
          }}
        >
          <Eye className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-[15deg]" />
          عرض
        </button>
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-body text-xs font-medium transition-all duration-200"
          style={{
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            color: '#3B82F6',
          }}
        >
          <Upload className="w-3.5 h-3.5" />
          رفع
        </button>
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-body text-xs font-medium transition-all duration-200"
          style={{
            background: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            color: '#3B82F6',
          }}
        >
          <Play className="w-3.5 h-3.5" />
          تشغيل
        </button>
      </div>
    </motion.div>
  );
}

// ---- Main Dashboard Component ----
export default function Dashboard() {
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  return (
    <div className="p-6 space-y-6">
      {/* ============ HERO SECTION ============ */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative rounded-2xl overflow-hidden"
        style={{
          height: 400,
          background: 'radial-gradient(circle at 30% 50%, #0A1628, #050B14)',
        }}
      >
        {/* Agent Swarm Canvas */}
        <AgentSwarm className="absolute inset-0" />

        {/* Globe representation (CSS-based wireframe) */}
        <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 1 }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
            className="relative"
            style={{ marginLeft: '20%', width: 300, height: 300 }}
          >
            {/* Wireframe globe - outer ring */}
            <div
              className="absolute inset-0 rounded-full"
              style={{
                border: '1px solid rgba(6, 182, 212, 0.15)',
                animation: 'spin 30s linear infinite',
              }}
            />
            {/* Wireframe globe - inner rings */}
            <div
              className="absolute inset-[15%] rounded-full"
              style={{
                border: '1px solid rgba(6, 182, 212, 0.1)',
                animation: 'spin 20s linear infinite reverse',
              }}
            />
            <div
              className="absolute inset-[30%] rounded-full"
              style={{
                border: '1px solid rgba(59, 130, 246, 0.1)',
                animation: 'spin 15s linear infinite',
              }}
            />
            {/* Center dot */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full"
              style={{
                background: 'radial-gradient(circle, #3B82F6, #06B6D4)',
                boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
              }}
            />
            {/* Orbital dots */}
            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
              <motion.div
                key={i}
                className="absolute w-1.5 h-1.5 rounded-full"
                style={{
                  background: i % 2 === 0 ? '#3B82F6' : '#06B6D4',
                  top: '50%',
                  left: '50%',
                }}
                animate={{
                  x: Math.cos((deg * Math.PI) / 180) * 140 - 3,
                  y: Math.sin((deg * Math.PI) / 180) * 140 - 3,
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  scale: { repeat: Infinity, duration: 3, delay: i * 0.5 },
                  x: { duration: 0 },
                  y: { duration: 0 },
                }}
              />
            ))}
          </motion.div>
        </div>

        {/* Hero Text */}
        <motion.div
          className="absolute bottom-0 right-0 p-8"
          style={{ zIndex: 10 }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
        >
          <h1
            className="font-display text-5xl font-bold mb-3"
            style={{
              background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Forensic Intelligence Platform
          </h1>
          <motion.p
            className="font-body text-base mb-5"
            style={{ color: '#94A3B8' }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
          >
            تحليل المكالمات — كشف الأنماط — ربط القضايا
          </motion.p>
          <motion.button
            onClick={() => setIsCommandOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full font-body text-sm font-medium transition-all duration-200"
            style={{
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              color: '#3B82F6',
            }}
            whileHover={{ background: 'rgba(59, 130, 246, 0.2)' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.6 }}
          >
            <Plus className="w-4 h-4" />
            اسأل الذكاء الاصطناعي...
          </motion.button>
        </motion.div>

        {/* Active agent pill */}
        <motion.div
          className="absolute top-6 left-6 flex items-center gap-2 px-3.5 py-1.5 rounded-full"
          style={{
            background: 'rgba(6, 182, 212, 0.1)',
            border: '1px solid rgba(6, 182, 212, 0.2)',
            zIndex: 10,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5 }}
        >
          <span className="relative inline-flex w-2 h-2 rounded-full" style={{ background: '#06B6D4' }}>
            <span
              className="absolute inset-0 rounded-full animate-pulse-dot"
              style={{ background: '#06B6D4' }}
            />
          </span>
          <span className="font-mono text-xs" style={{ color: '#06B6D4' }}>
            299/300 Active
          </span>
        </motion.div>
      </motion.section>

      {/* ============ CASE CARDS ROW ============ */}
      <motion.section
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* Upload Zone Card */}
        <motion.div
          variants={cardEntrance}
          className="rounded-xl flex flex-col items-center justify-center gap-3 p-8 transition-all duration-200"
          style={{
            background: '#0D1420',
            border: `2px ${dragOver ? 'solid' : 'dashed'}`,
            borderColor: dragOver ? '#3B82F6' : '#1A2840',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
          }}
          onDragEnter={() => setDragOver(true)}
          onDragLeave={() => setDragOver(false)}
          onDragOver={e => e.preventDefault()}
          onDrop={() => setDragOver(false)}
        >
          <Upload
            className="w-10 h-10 animate-float"
            style={{ color: '#475569' }}
          />
          <span className="font-body text-base font-semibold text-text-primary">
            أرسل ملفات CDR للتحليل
          </span>
          <span className="font-body text-[13px]" style={{ color: '#94A3B8' }}>
            (أو اسحب الملفات هنا)
          </span>
          <span className="font-mono text-xs" style={{ color: '#475569' }}>
            CSV, Excel, JSON, XML, PDF
          </span>
          <div className="flex items-center gap-3 mt-2">
            <button
              className="px-4 py-2 rounded-lg font-body text-sm font-semibold transition-all duration-200 hover:brightness-110"
              style={{
                background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                color: '#F8FAFC',
              }}
            >
              اختر ملف
            </button>
            <button
              className="px-4 py-2 rounded-lg font-body text-sm font-medium transition-all duration-200"
              style={{
                background: '#121C2B',
                border: '1px solid #1A2840',
                color: '#94A3B8',
              }}
            >
              تحليل سريع
            </button>
          </div>
        </motion.div>

        {/* Case Cards */}
        {caseCards.map((c, i) => (
          <CaseCard key={c.id} c={c} index={i} />
        ))}
      </motion.section>

      {/* ============ KPI METRICS BAR ============ */}
      <motion.section
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {kpis.map((kpi, i) => (
          <KpiCard key={kpi.label} kpi={kpi} index={i} />
        ))}
      </motion.section>

      {/* ============ TIMELINE + ALERTS ============ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Timeline */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="rounded-xl p-5"
          style={{
            background: '#0D1420',
            border: '1px solid #1A2840',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
          }}
        >
          <h2 className="font-display text-lg font-semibold text-text-primary mb-5">
            الخط الزمني للنشاط
          </h2>
          <div className="relative">
            {/* Vertical line */}
            <div
              className="absolute right-[18px] top-2 bottom-2 w-px"
              style={{ background: '#1A2840' }}
            />
            <div className="space-y-4">
              {timelineEvents.map((event, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 0.3 }}
                  className="flex items-start gap-3 relative"
                >
                  <div
                    className="w-[9px] h-[9px] rounded-full flex-shrink-0 mt-1.5 relative z-10"
                    style={{
                      background: i === timelineEvents.length - 1 ? '#3B82F6' : '#06B6D4',
                      border: '2px solid #0D1420',
                      boxShadow: i === timelineEvents.length - 1 ? '0 0 8px rgba(59, 130, 246, 0.4)' : 'none',
                    }}
                  />
                  <div className="flex-1">
                    <span className="font-mono text-xs font-medium" style={{ color: '#3B82F6' }}>
                      {event.time}
                    </span>
                    <p className="font-body text-sm text-text-primary mt-0.5">
                      {event.text}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Alerts Feed */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="rounded-xl overflow-hidden"
          style={{
            background: '#0D1420',
            border: '1px solid #1A2840',
            boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
          }}
        >
          <div className="p-5 pb-3">
            <h2 className="font-display text-lg font-semibold text-text-primary">
              تنبيهات النظام
            </h2>
          </div>
          <div className="max-h-[300px] overflow-y-auto">
            {alerts.map((alert, i) => {
              const sev = severityConfig[alert.severity];
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.05, duration: 0.3, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
                  className="flex items-start gap-3 px-5 py-3 transition-colors duration-200 hover:bg-[#121C2B]"
                  style={{ borderBottom: '1px solid #1A2840' }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5"
                    style={{ background: sev.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span
                        className="font-mono text-[11px] font-medium px-1.5 py-0.5 rounded"
                        style={{
                          background: `${sev.color}15`,
                          color: sev.color,
                        }}
                      >
                        [{sev.label}]
                      </span>
                      {alert.agent > 0 && (
                        <span className="font-mono text-[11px]" style={{ color: '#475569' }}>
                          الوكيل #{alert.agent}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-sm text-text-primary">
                      {alert.text}
                    </p>
                    {alert.context && (
                      <p className="font-body text-[13px] mt-0.5" style={{ color: '#94A3B8' }}>
                        {alert.context}
                      </p>
                    )}
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      {alert.time}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* Command Bar Modal */}
      {isCommandOpen && <CommandBar onClose={() => setIsCommandOpen(false)} />}
    </div>
  );
}
