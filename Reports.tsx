import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Plus,
  GitCompareArrows,
  LayoutGrid,
  List,
  Eye,
  Download,
  Trash2,
  ChevronDown,
  X,
  Check,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Report {
  id: string;
  title: string;
  caseNumber: string;
  date: string;
  recordCount: number;
  fileCount: number;
  suspectCount: number;
  status: 'pending' | 'complete';
  type: 'analytical' | 'summary' | 'comparison';
  description?: string;
  linkedCases?: number;
  sharedNumbers?: number;
  sharedImei?: number;
}

/* ------------------------------------------------------------------ */
/*  Data                                                               */
/* ------------------------------------------------------------------ */

const reportsData: Report[] = [
  {
    id: 'CDR-2025-0130',
    title: 'تقرير قضية الشامية',
    caseNumber: 'CDR-2025-0130',
    date: '2025-01-30',
    recordCount: 1550,
    fileCount: 11,
    suspectCount: 16,
    status: 'complete',
    type: 'analytical',
  },
  {
    id: 'CDR-2025-0206',
    title: 'تقرير قضية الدغارة',
    caseNumber: 'CDR-2025-0206',
    date: '2025-02-06',
    recordCount: 16730,
    fileCount: 20,
    suspectCount: 63,
    status: 'complete',
    type: 'analytical',
  },
  {
    id: 'CDR-2025-0602',
    title: 'تقرير قضية الحلة',
    caseNumber: 'CDR-2025-0602',
    date: '2025-06-02',
    recordCount: 333,
    fileCount: 9,
    suspectCount: 25,
    status: 'pending',
    type: 'analytical',
  },
  {
    id: 'CDR-LINK-001',
    title: 'تقرير ربط القضايا',
    caseNumber: 'CDR-LINK-001',
    date: '2025-06-02',
    recordCount: 0,
    fileCount: 0,
    suspectCount: 0,
    status: 'complete',
    type: 'comparison',
    sharedNumbers: 30,
    sharedImei: 1,
    linkedCases: 3,
  },
];

const typeFilters = [
  { key: 'all', label: 'الكل' },
  { key: 'analytical', label: 'تحليلي' },
  { key: 'summary', label: 'ملخص' },
  { key: 'comparison', label: 'مقارنة' },
];

const statusFilters = [
  { key: 'all', label: 'الكل' },
  { key: 'complete', label: 'مكتمل' },
  { key: 'pending', label: 'مسودة' },
];

/* ------------------------------------------------------------------ */
/*  Animation helpers                                                  */
/* ------------------------------------------------------------------ */

const easeEnter = [0, 0, 0.2, 1] as [number, number, number, number];

const cardVariants = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.06, duration: 0.4, ease: easeEnter },
  }),
};

/* ------------------------------------------------------------------ */
/*  Report Card Component                                              */
/* ------------------------------------------------------------------ */

function ReportCard({
  report,
  index,
  isExpanded,
  onToggle,
}: {
  report: Report;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const isComparison = report.type === 'comparison';

  return (
    <motion.div
      layout
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="rounded-xl overflow-hidden cursor-pointer"
      style={{
        background: '#0D1420',
        border: '1px solid #1A2840',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
      }}
      onClick={onToggle}
    >
      {/* Card Header */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background:
                  report.type === 'analytical'
                    ? 'rgba(59, 130, 246, 0.1)'
                    : report.type === 'comparison'
                      ? 'rgba(245, 158, 11, 0.1)'
                      : 'rgba(6, 182, 212, 0.1)',
              }}
            >
              <FileText
                className="w-5 h-5"
                style={{
                  color:
                    report.type === 'analytical'
                      ? '#3B82F6'
                      : report.type === 'comparison'
                        ? '#F59E0B'
                        : '#06B6D4',
                }}
              />
            </div>
            <div>
              <h3
                className="font-body text-base font-semibold"
                style={{ color: '#F8FAFC' }}
              >
                {report.title}
              </h3>
              <p
                className="font-mono text-xs mt-0.5"
                style={{ color: '#475569' }}
              >
                {report.caseNumber}
              </p>
            </div>
          </div>
          <span
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-xs font-medium"
            style={{
              background:
                report.status === 'complete'
                  ? 'rgba(6, 182, 212, 0.1)'
                  : 'rgba(245, 158, 11, 0.1)',
              color:
                report.status === 'complete' ? '#06B6D4' : '#F59E0B',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background:
                  report.status === 'complete' ? '#06B6D4' : '#F59E0B',
              }}
            />
            {report.status === 'complete' ? 'مكتمل' : 'معلق'}
          </span>
        </div>

        {/* Metadata rows */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
              التاريخ
            </span>
            <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
              {report.date}
            </span>
          </div>

          {isComparison ? (
            <>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  الأرقام
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  {report.sharedNumbers} رقم مشترك
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  IMEI
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  {report.sharedImei} IMEI مشترك
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  الربط
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  ربط {report.linkedCases} قضايا
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  السجلات
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  {report.recordCount.toLocaleString()} سجل
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  الملفات
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  {report.fileCount} ملف
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-body text-xs" style={{ color: '#475569', width: 60 }}>
                  مشبوه
                </span>
                <span className="font-mono text-xs" style={{ color: '#94A3B8' }}>
                  {report.suspectCount} رقم مشبوه
                </span>
              </div>
            </>
          )}
        </div>

        {/* Divider + Actions */}
        <div
          className="mt-4 pt-3 flex items-center justify-between"
          style={{ borderTop: '1px solid #1A2840' }}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all duration-200 hover:brightness-110"
              style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
              }}
            >
              <Eye className="w-3.5 h-3.5" style={{ color: '#3B82F6' }} />
              <span className="font-body text-xs font-medium" style={{ color: '#3B82F6' }}>
                معاينة
              </span>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all duration-200 hover:brightness-110"
              style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
              }}
            >
              <Download className="w-3.5 h-3.5" style={{ color: '#3B82F6' }} />
              <span className="font-body text-xs font-medium" style={{ color: '#3B82F6' }}>
                تحميل
              </span>
            </button>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); }}
            className="flex items-center justify-center w-7 h-7 rounded-md transition-all duration-200 hover:bg-[#121C2B]"
          >
            <Trash2 className="w-3.5 h-3.5" style={{ color: '#475569' }} />
          </button>
        </div>
      </div>

      {/* Expandable Detail Panel */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: easeEnter }}
            className="overflow-hidden"
          >
            <div
              className="p-5 space-y-3"
              style={{
                borderTop: '1px solid #1A2840',
                background: 'rgba(18, 28, 43, 0.5)',
              }}
            >
              <h4
                className="font-body text-sm font-semibold mb-2"
                style={{ color: '#F8FAFC' }}
              >
                تفاصيل التقرير
              </h4>
              {isComparison ? (
                <>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>القضايا المرتبطة</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.linkedCases}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>الأرقام المشتركة</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.sharedNumbers}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>IMEI مشترك</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.sharedImei}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>إجمالي السجلات</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.recordCount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>عدد الملفات</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.fileCount}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>الأرقام المشبوهة</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#F8FAFC' }}>{report.suspectCount}</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5" style={{ borderBottom: '1px solid rgba(26, 40, 64, 0.5)' }}>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>حالة التحليل</span>
                    <span
                      className="font-mono text-xs px-2 py-0.5 rounded-md"
                      style={{
                        background: report.status === 'complete' ? 'rgba(6, 182, 212, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                        color: report.status === 'complete' ? '#06B6D4' : '#F59E0B',
                      }}
                    >
                      {report.status === 'complete' ? 'مكتمل' : 'قيد التنفيذ'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-1.5">
                    <span className="font-body text-xs" style={{ color: '#475569' }}>رقم القضية</span>
                    <span className="font-mono text-sm font-semibold" style={{ color: '#3B82F6' }}>{report.caseNumber}</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Reports Page                                                  */
/* ------------------------------------------------------------------ */

export default function Reports() {
  const [activeTypeFilter, setActiveTypeFilter] = useState('all');
  const [activeStatusFilter, setActiveStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  const filteredReports = reportsData.filter((r) => {
    const typeMatch = activeTypeFilter === 'all' || r.type === activeTypeFilter;
    const statusMatch = activeStatusFilter === 'all' || r.status === activeStatusFilter;
    return typeMatch && statusMatch;
  });

  return (
    <div className="p-6 lg:p-8" style={{ direction: 'rtl' }}>
      {/* ── Page Title Bar ── */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: easeEnter }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6"
      >
        <div>
          <h1 className="font-display text-2xl font-semibold" style={{ color: '#F8FAFC' }}>
            التقارير الجنائية
          </h1>
          <p className="font-body text-sm mt-1" style={{ color: '#475569' }}>
            Forensic Reports Archive — {filteredReports.length} تقرير
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="flex items-center gap-2 h-10 px-5 rounded-lg font-body text-sm font-semibold transition-all duration-200 hover:brightness-110"
            style={{
              background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
              color: '#F8FAFC',
            }}
          >
            <Plus className="w-4 h-4" />
            تقرير جديد
          </button>
          <button
            className="flex items-center gap-2 h-10 px-4 rounded-lg font-body text-sm font-medium transition-all duration-200"
            style={{
              background: '#121C2B',
              border: '1px solid #1A2840',
              color: '#94A3B8',
            }}
          >
            <GitCompareArrows className="w-4 h-4" />
            مقارنة التقارير
          </button>
          <div
            className="flex items-center rounded-lg overflow-hidden"
            style={{ border: '1px solid #1A2840' }}
          >
            <button
              onClick={() => setViewMode('grid')}
              className="w-8 h-8 flex items-center justify-center transition-all duration-200"
              style={{
                background: viewMode === 'grid' ? 'linear-gradient(135deg, #3B82F6, #06B6D4)' : '#121C2B',
                color: '#F8FAFC',
              }}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className="w-8 h-8 flex items-center justify-center transition-all duration-200"
              style={{
                background: viewMode === 'list' ? 'linear-gradient(135deg, #3B82F6, #06B6D4)' : '#121C2B',
                color: '#F8FAFC',
              }}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* ── Filter Bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1, ease: easeEnter }}
        className="flex flex-wrap items-center gap-3 p-4 rounded-xl mb-6"
        style={{ background: '#0A111D', borderBottom: '1px solid #1A2840' }}
      >
        {/* Status filters */}
        <div className="flex items-center gap-1.5">
          {statusFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveStatusFilter(f.key)}
              className="px-3 py-1.5 rounded-md font-body text-xs font-medium transition-all duration-200"
              style={{
                background:
                  activeStatusFilter === f.key
                    ? 'linear-gradient(135deg, #3B82F6, #06B6D4)'
                    : 'transparent',
                color: activeStatusFilter === f.key ? '#F8FAFC' : '#94A3B8',
                border:
                  activeStatusFilter === f.key
                    ? 'none'
                    : '1px solid #1A2840',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ width: '1px', height: 20, background: '#1A2840' }} />

        {/* Type filters */}
        <div className="flex items-center gap-1.5">
          {typeFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActiveTypeFilter(f.key)}
              className="px-3 py-1.5 rounded-md font-body text-xs font-medium transition-all duration-200"
              style={{
                background:
                  activeTypeFilter === f.key
                    ? 'linear-gradient(135deg, #3B82F6, #06B6D4)'
                    : 'transparent',
                color: activeTypeFilter === f.key ? '#F8FAFC' : '#94A3B8',
                border:
                  activeTypeFilter === f.key
                    ? 'none'
                    : '1px solid #1A2840',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── Reports Grid ── */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredReports.map((report, i) => (
            <ReportCard
              key={report.id}
              report={report}
              index={i}
              isExpanded={expandedId === report.id}
              onToggle={() =>
                setExpandedId(expandedId === report.id ? null : report.id)
              }
            />
          ))}
        </div>
      ) : (
        /* ── List View ── */
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl overflow-hidden"
          style={{
            background: '#0D1420',
            border: '1px solid #1A2840',
          }}
        >
          {filteredReports.map((report, i) => (
            <motion.div
              key={report.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03, duration: 0.15, ease: easeEnter }}
              className="flex items-center gap-4 px-4 py-3 transition-colors duration-200 hover:bg-[#121C2B] cursor-pointer"
              style={{
                borderBottom: '1px solid #1A2840',
              }}
              onClick={() => setExpandedId(expandedId === report.id ? null : report.id)}
            >
              <FileText className="w-5 h-5 flex-shrink-0" style={{ color: '#3B82F6' }} />
              <div className="flex-1 min-w-0">
                <p className="font-body text-sm font-medium truncate" style={{ color: '#F8FAFC' }}>
                  {report.title}
                </p>
              </div>
              <span className="font-mono text-xs hidden lg:block" style={{ color: '#94A3B8', width: 120 }}>
                {report.caseNumber}
              </span>
              <span className="font-mono text-xs hidden md:block" style={{ color: '#475569', width: 100 }}>
                {report.date}
              </span>
              <span
                className="px-2.5 py-1 rounded-md font-mono text-xs font-medium"
                style={{
                  background: report.status === 'complete' ? 'rgba(6, 182, 212, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: report.status === 'complete' ? '#06B6D4' : '#F59E0B',
                  width: 70,
                  textAlign: 'center',
                }}
              >
                {report.status === 'complete' ? 'مكتمل' : 'معلق'}
              </span>
              <div className="flex items-center gap-1">
                <button className="w-7 h-7 flex items-center justify-center rounded-md transition-colors duration-200 hover:bg-[#0D1420]">
                  <Eye className="w-3.5 h-3.5" style={{ color: '#475569' }} />
                </button>
                <button className="w-7 h-7 flex items-center justify-center rounded-md transition-colors duration-200 hover:bg-[#0D1420]">
                  <Download className="w-3.5 h-3.5" style={{ color: '#475569' }} />
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* ── Generate Report Modal ── */}
      <AnimatePresence>
        {showGenerateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style={{
              background: 'rgba(5, 11, 20, 0.8)',
              backdropFilter: 'blur(8px)',
            }}
            onClick={() => setShowGenerateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-lg rounded-2xl overflow-hidden"
              style={{
                background: '#0A111D',
                border: '1px solid #1A2840',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                className="flex items-center justify-between px-6 py-5"
                style={{ borderBottom: '1px solid #1A2840' }}
              >
                <h3 className="font-body text-lg font-semibold" style={{ color: '#F8FAFC' }}>
                  إنشاء تقرير جديد
                </h3>
                <button
                  onClick={() => setShowGenerateModal(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-[#121C2B]"
                >
                  <X className="w-4 h-4" style={{ color: '#94A3B8' }} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                {/* Case Select */}
                <div>
                  <label className="block font-body text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>
                    اختر القضية
                  </label>
                  <button
                    className="w-full h-11 px-4 rounded-lg flex items-center justify-between font-body text-sm"
                    style={{
                      background: '#121C2B',
                      border: '1px solid #1A2840',
                      color: '#94A3B8',
                    }}
                  >
                    <span>CDR-2025-0130: قضية الشامية</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Report Type */}
                <div>
                  <label className="block font-body text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>
                    نوع التقرير
                  </label>
                  <div className="flex gap-2">
                    {['تحليلي', 'ملخص', 'مقارنة'].map((t, i) => (
                      <button
                        key={t}
                        className="flex-1 h-10 rounded-lg font-body text-sm font-medium transition-all duration-200"
                        style={{
                          background: i === 0 ? 'linear-gradient(135deg, #3B82F6, #06B6D4)' : '#121C2B',
                          border: i === 0 ? 'none' : '1px solid #1A2840',
                          color: '#F8FAFC',
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Content Options */}
                <div>
                  <label className="block font-body text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>
                    المحتوى
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {['تحليل الشبكة', 'الجدول الزمني', 'النتائج', 'نشاط الوكلاء', 'الأنماط المكتشفة', 'البيانات الخام'].map((opt, i) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-colors duration-200 hover:bg-[#121C2B]"
                        style={{ border: '1px solid #1A2840' }}
                      >
                        <div
                          className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
                          style={{
                            background: i < 4 ? '#3B82F6' : 'transparent',
                            border: i < 4 ? 'none' : '1px solid #475569',
                          }}
                        >
                          {i < 4 && <Check className="w-3 h-3" style={{ color: '#F8FAFC' }} />}
                        </div>
                        <span className="font-body text-xs" style={{ color: '#94A3B8' }}>
                          {opt}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Extra Instructions */}
                <div>
                  <label className="block font-body text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>
                    تعليمات إضافية
                  </label>
                  <textarea
                    placeholder="اكتب أي تعليمات خاصة للذكاء الاصطناعي..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-lg font-body text-sm outline-none resize-none"
                    style={{
                      background: '#121C2B',
                      border: '1px solid #1A2840',
                      color: '#F8FAFC',
                    }}
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div
                className="flex items-center justify-end gap-3 px-6 py-4"
                style={{ borderTop: '1px solid #1A2840' }}
              >
                <button
                  onClick={() => setShowGenerateModal(false)}
                  className="h-10 px-5 rounded-lg font-body text-sm font-medium transition-all duration-200"
                  style={{
                    background: '#121C2B',
                    border: '1px solid #1A2840',
                    color: '#94A3B8',
                  }}
                >
                  إلغاء
                </button>
                <button
                  onClick={() => setShowGenerateModal(false)}
                  className="h-10 px-5 rounded-lg font-body text-sm font-semibold transition-all duration-200 hover:brightness-110"
                  style={{
                    background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                    color: '#F8FAFC',
                  }}
                >
                  إنشاء التقرير
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
