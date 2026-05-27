import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Network,
  Clock,
  Flag,
  MessageSquare,
  Send,
  Mic,
  Bot,
  User,
  ChevronDown,
  ChevronUp,
  Filter,
  ArrowUpDown,
  X,
  Phone,
  Eye,
  Settings,
  Download,
  Sparkles,
} from 'lucide-react';
import * as d3 from 'd3';

// ------------------------------------------------------------------
// Types
// ------------------------------------------------------------------

type TabId = 'agents' | 'nodegraph' | 'timeline' | 'flagged' | 'conversation';
type AgentStatus = 'active' | 'paused' | 'warning' | 'investigating';
type Severity = 'critical' | 'high' | 'medium' | 'low';

interface Agent {
  id: number;
  name: string;
  status: AgentStatus;
  currentTask: string;
  progress: number;
  results: number;
  target?: string;
}

interface TimelineEvent {
  id: number;
  time: string;
  from: string;
  to: string;
  duration: string;
  agentId: number;
  type: string;
  caseName: string;
  tags: string[];
}

interface FlaggedItem {
  id: number;
  severity: Severity;
  title: string;
  number: string;
  agentId: number;
  time: string;
  caseId: string;
  description: string;
  evidence: string[];
  imei: string;
  locations: string;
  crossRefs: number;
  riskScore: number;
}

interface ChatMessage {
  id: number;
  sender: 'ai' | 'user';
  text: string;
  actions?: string[];
}

interface GraphNode {
  id: string;
  phone: string;
  label: string;
  suspicion: number;
  degree: number;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  calls: number;
  strength: number;
}

// ------------------------------------------------------------------
// Mock Data
// ------------------------------------------------------------------

const AGENTS: Agent[] = [
  ...Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name: `تحليل بيانات #${String(i + 1).padStart(3, '0')}`,
    status: 'active' as AgentStatus,
    currentTask: i === 41 ? 'اكتشاف مهم — نمط متكرر' : 'تحليل سجلات الاتصال',
    progress: Math.floor(Math.random() * 40) + 60,
    results: Math.floor(Math.random() * 30),
    target: `78${String(Math.floor(Math.random() * 99)).padStart(2, '0')}XXXX${String(Math.floor(Math.random() * 999)).padStart(3, '0')}`,
  })),
  ...Array.from({ length: 8 }, (_, i) => ({
    id: i + 101,
    name: `محقق #${String(i + 101).padStart(3, '0')}`,
    status: 'investigating' as AgentStatus,
    currentTask: i === 36 ? 'اكتشاف مهم — رقم محظور' : 'تحقيق في ارتباطات الرقم',
    progress: Math.floor(Math.random() * 50) + 30,
    results: Math.floor(Math.random() * 20) + 5,
    target: `78${String(Math.floor(Math.random() * 99)).padStart(2, '0')}XXXX${String(Math.floor(Math.random() * 999)).padStart(3, '0')}`,
  })),
];

// Ensure specific warning agents
const warningAgents = [42, 137, 299];
warningAgents.forEach((id) => {
  const existing = AGENTS.find((a) => a.id === id);
  if (existing) {
    existing.status = 'warning';
  } else {
    AGENTS.push({
      id,
      name: `وكيل #${String(id).padStart(3, '0')}`,
      status: 'warning',
      currentTask: 'اكتشاف مهم — يتطلب مراجعة',
      progress: 15,
      results: 1,
      target: id === 42 ? '7826963756' : id === 137 ? '7807291869' : '7830361677',
    });
  }
});

const TIMELINE_EVENTS: TimelineEvent[] = [
  { id: 1, time: '10:42 AM', from: '7826963756', to: '7807291869', duration: '4:32 د', agentId: 42, type: 'صوتي', caseName: 'الشامية', tags: ['مشتبه', 'اكتشاف مهم'] },
  { id: 2, time: '10:38 AM', from: '7826963756', to: '7870828865', duration: '1:15 د', agentId: 15, type: 'صوتي', caseName: 'الشامية', tags: ['مرتبط'] },
  { id: 3, time: '10:25 AM', from: '7807291869', to: '7827793650', duration: '0:45 د', agentId: 87, type: 'صوتي', caseName: 'الدغارة', tags: [] },
  { id: 4, time: '10:15 AM', from: '7826963756', to: '7807291869', duration: '6:20 د', agentId: 42, type: 'صوتي', caseName: 'الشامية', tags: ['مشتبه'] },
  { id: 5, time: '10:02 AM', from: '7870828865', to: '7830361677', duration: '2:10 د', agentId: 15, type: 'صوتي', caseName: 'الدغارة', tags: [] },
  { id: 6, time: '09:45 AM', from: '7826963756', to: '7864758367', duration: '3:45 د', agentId: 42, type: 'صوتي', caseName: 'الشامية', tags: ['مشتبه', 'نمط متكرر'] },
  { id: 7, time: '09:30 AM', from: '7803596157', to: '7815055590', duration: '1:50 د', agentId: 128, type: 'صوتي', caseName: 'الدغارة', tags: ['مرتبط'] },
  { id: 8, time: '09:15 AM', from: '7826963756', to: '7827793650', duration: '5:12 د', agentId: 42, type: 'صوتي', caseName: 'الشامية', tags: ['مشتبه'] },
  { id: 9, time: '08:50 AM', from: '7864758367', to: '7830361677', duration: '0:30 د', agentId: 203, type: 'نصي', caseName: 'الدغارة', tags: [] },
  { id: 10, time: '08:30 AM', from: '7826963756', to: '7807291869', duration: '7:45 د', agentId: 42, type: 'صوتي', caseName: 'الشامية', tags: ['مشتبه', 'حرج'] },
];

const FLAGGED_ITEMS: FlaggedItem[] = [
  { id: 1, severity: 'critical', title: 'نمط مكالمات متكرر — الرقم 7826963756', number: '7826963756', agentId: 42, time: '10:42 AM', caseId: 'CDR-1024', description: 'اكتشف الوكيل #42 نمط مكالمات متكرر غير طبيعي — 47 مكالمة في 6 ساعات من نفس الرقم إلى 3 أرقام مختلفة في نفس المنطقة.', evidence: ['47 مكالمة صادرة في 6 ساعات', 'متوسط المدة: 2:30 دقيقة', 'جميع المكالمات إلى نفس المنطقة الجغرافية', 'تطابق نمط مع قضية CDR-1018'], imei: '351234567890123', locations: 'بغداد / الشامية', crossRefs: 3, riskScore: 98 },
  { id: 2, severity: 'high', title: 'رقم محظور — محاولة اتصال', number: '7807291869', agentId: 87, time: '10:25 AM', caseId: 'CDR-1024', description: 'رقم محظور محاول اتصال مرتبط بقضية سابقة.', evidence: ['الرقم موجود في قائمة المحظورات', '3 محاولات اتصال في 10 دقائق'], imei: '359876543210987', locations: 'بغداد / الدغارة', crossRefs: 1, riskScore: 85 },
  { id: 3, severity: 'medium', title: 'نشاط ليلي مرتفع — الرقم 7870828865', number: '7870828865', agentId: 15, time: '09:45 AM', caseId: 'CDR-1024', description: '23 مكالمة بين الساعة 2-5 صباحاً.', evidence: ['23 مكالمة 2-5 AM', 'جميع المكالمات صادرة'], imei: '351111222333444', locations: 'بغداد / الكرادة', crossRefs: 0, riskScore: 62 },
  { id: 4, severity: 'medium', title: 'ارتباط جديد — تطابق زمني', number: '7864758367', agentId: 128, time: '09:30 AM', caseId: 'CDR-1025', description: 'تطابق زمني بين مكالمات هذا الرقم ورقم آخر في قضية منفصلة.', evidence: ['تطابق زمني 0.87', 'نفس منطقة الاتصال'], imei: '357777888999000', locations: 'بغداد / الدغارة', crossRefs: 1, riskScore: 55 },
  { id: 5, severity: 'low', title: 'مكالمة قصيرة متكررة — الرقم 7830361677', number: '7830361677', agentId: 203, time: '08:50 AM', caseId: 'CDR-1025', description: '12 مكالمة قصيرة أقل من 30 ثانية.', evidence: ['12 مكالمة < 30 ثانية', 'نمط غير طبيعي'], imei: '354444555666777', locations: 'بغداد / الصدر', crossRefs: 0, riskScore: 35 },
];

const CHAT_MESSAGES: ChatMessage[] = [
  { id: 1, sender: 'ai', text: 'تم تحليل 126 سجل مكالمة. هناك 23 نمط مشبوه تم رصده. هل تريد التفصيل؟' },
  { id: 2, sender: 'user', text: 'أظهر الارتباطات الأقوى' },
  { id: 3, sender: 'ai', text: 'الارتباط الأقوى بين الرقمين 7826963756 و 7807291869 بدرجة 0.92. 47 مكالمة مشتركة. الرقم 7826963756 يظهر نمط اتصال غير طبيعي مع 3 أرقام إضافية.', actions: ['عرض على الشبكة', 'عرض التفاصيل'] },
  { id: 4, sender: 'user', text: 'هل هناك علاقة مع قضية الدغارة؟' },
  { id: 5, sender: 'ai', text: 'نعم. الرقم 7826963756 له ارتباط زمني مع الرقم 7870828865 في قضية الدغارة CDR-1025. هناك تطابق في توقيت المكالمات بنسبة 78%.' },
  { id: 6, sender: 'user', text: 'اعرض الأرقام المشتركة بين القضيتين' },
  { id: 7, sender: 'ai', text: 'تم العثور على رقم مشترك واحد بين قضيتي الشامية والدغارة: 7826963756. هذا الرقم هو العقدة المركزية في شبكة الاتصال. هل تريد استعراض التسلسل الزمني؟' },
];

const GRAPH_NODES: GraphNode[] = [
  { id: 'n1', phone: '7826963756', label: '7826963756', suspicion: 1.0, degree: 0 },
  { id: 'n2', phone: '7807291869', label: '7807291869', suspicion: 0.8, degree: 1 },
  { id: 'n3', phone: '7870828865', label: '7870828865', suspicion: 0.7, degree: 1 },
  { id: 'n4', phone: '7803596157', label: '7803596157', suspicion: 0.6, degree: 1 },
  { id: 'n5', phone: '7864758367', label: '7864758367', suspicion: 0.6, degree: 1 },
  { id: 'n6', phone: '7827793650', label: '7827793650', suspicion: 0.4, degree: 2 },
  { id: 'n7', phone: '7830361677', label: '7830361677', suspicion: 0.4, degree: 2 },
  { id: 'n8', phone: '7815055590', label: '7815055590', suspicion: 0.3, degree: 2 },
];

const GRAPH_LINKS: GraphLink[] = [
  { source: 'n1', target: 'n2', calls: 47, strength: 1.0 },
  { source: 'n1', target: 'n3', calls: 23, strength: 0.8 },
  { source: 'n1', target: 'n4', calls: 15, strength: 0.7 },
  { source: 'n1', target: 'n5', calls: 12, strength: 0.7 },
  { source: 'n2', target: 'n6', calls: 8, strength: 0.4 },
  { source: 'n3', target: 'n7', calls: 6, strength: 0.4 },
  { source: 'n4', target: 'n8', calls: 5, strength: 0.4 },
  { source: 'n5', target: 'n7', calls: 4, strength: 0.3 },
  { source: 'n6', target: 'n8', calls: 3, strength: 0.3 },
];

// ------------------------------------------------------------------
// Constants
// ------------------------------------------------------------------

const TABS: { id: TabId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'agents', label: 'الوكلاء', icon: LayoutGrid },
  { id: 'nodegraph', label: 'الرسم البياني', icon: Network },
  { id: 'timeline', label: 'الخط الزمني', icon: Clock },
  { id: 'flagged', label: 'مُعلّم', icon: Flag },
  { id: 'conversation', label: 'المحادثة', icon: MessageSquare },
];

const STATUS_COLORS: Record<AgentStatus, string> = {
  active: '#06B6D4',
  paused: '#F59E0B',
  warning: '#EF4444',
  investigating: '#3B82F6',
};

const STATUS_LABELS: Record<AgentStatus, string> = {
  active: 'نشط',
  paused: 'متوقف',
  warning: 'تنبيه',
  investigating: 'يحقق',
};

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#EF4444',
  high: '#F59E0B',
  medium: '#3B82F6',
  low: '#06B6D4',
};

const SEVERITY_LABELS_AR: Record<Severity, string> = {
  critical: 'حرج',
  high: 'مرتفع',
  medium: 'متوسط',
  low: 'منخفض',
};

const easeEnter = [0, 0, 0.2, 1] as [number, number, number, number];
const easeSmooth = [0.4, 0, 0.2, 1] as [number, number, number, number];

// ------------------------------------------------------------------
// Sub-components
// ------------------------------------------------------------------

function CaseInfoBar() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: easeEnter }}
      className="flex items-center justify-between px-6 h-20 shrink-0"
      style={{ background: '#0A111D', borderBottom: '1px solid #1A2840' }}
    >
      {/* Left cluster */}
      <div className="flex items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-lg font-bold" style={{ color: '#3B82F6' }}>#CDR-1024</span>
            <span
              className="px-2 py-0.5 rounded-md text-xs font-medium"
              style={{ background: 'rgba(6, 182, 212, 0.1)', color: '#06B6D4' }}
            >
              نشط
            </span>
          </div>
          <p className="font-body text-sm mt-1" style={{ color: '#F8FAFC' }}>توزيع المخدرات — حي النزهة</p>
        </div>
      </div>

      {/* Center cluster */}
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#06B6D4' }} />
          <span className="font-mono text-sm" style={{ color: '#06B6D4' }}>18 وكيل نشط</span>
        </div>
        <div>
          <span
            className="font-display text-2xl font-bold"
            style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
          >
            42%
          </span>
        </div>
        <div>
          <span className="font-mono text-sm" style={{ color: '#475569' }}>126 نتيجة</span>
        </div>
      </div>

      {/* Right cluster */}
      <div className="flex items-center gap-2">
        <button
          className="flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200 hover:brightness-110"
          style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
        >
          <Sparkles className="w-4 h-4" />
          <span className="font-body text-sm">تحليل الذكاء الاصطناعي</span>
        </button>
        <button
          className="flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium transition-all duration-200"
          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
        >
          <Download className="w-4 h-4" />
          <span className="font-body text-sm">تصدير</span>
        </button>
        <button
          className="w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-200"
          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

// ==================== Tab 1: Agents ====================

function AgentsTab() {
  const [filter, setFilter] = useState<AgentStatus | 'all'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return AGENTS;
    return AGENTS.filter((a) => a.status === filter);
  }, [filter]);

  const filters: { key: AgentStatus | 'all'; label: string }[] = [
    { key: 'all', label: 'الكل' },
    { key: 'active', label: 'نشط' },
    { key: 'investigating', label: 'يحقق' },
    { key: 'warning', label: 'تنبيه' },
    { key: 'paused', label: 'متوقف' },
  ];

  return (
    <div className="p-6 h-full overflow-auto">
      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-6">
        <Filter className="w-4 h-4" style={{ color: '#475569' }} />
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
            style={
              filter === f.key
                ? { background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }
                : { background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Agent grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <AnimatePresence mode="popLayout">
          {filtered.map((agent, i) => (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2, delay: i * 0.03, ease: easeEnter }}
              className="rounded-xl p-4 transition-all duration-200 hover:border-[#243A5C]"
              style={{ background: '#0D1420', border: '1px solid #1A2840' }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-sm font-medium" style={{ color: '#3B82F6' }}>
                  #{String(agent.id).padStart(3, '0')}
                </span>
                <span
                  className="flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium"
                  style={{
                    background: `${STATUS_COLORS[agent.status]}15`,
                    color: STATUS_COLORS[agent.status],
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[agent.status] }} />
                  {STATUS_LABELS[agent.status]}
                </span>
              </div>
              <p className="font-body text-xs mb-3" style={{ color: '#94A3B8' }}>{agent.name}</p>
              <p className="font-body text-xs mb-3 truncate" style={{ color: '#475569' }}>{agent.currentTask}</p>
              {agent.target && (
                <p className="font-mono text-xs mb-3" style={{ color: '#06B6D4' }}>{agent.target}</p>
              )}
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-body text-xs" style={{ color: '#475569' }}>التقدم</span>
                  <span className="font-mono text-xs" style={{ color: '#F8FAFC' }}>{agent.progress}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1A2840' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${agent.progress}%` }}
                    transition={{ duration: 0.8, ease: easeEnter }}
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(90deg, #3B82F6, #06B6D4)' }}
                  />
                </div>
              </div>
              <div className="mt-3 pt-3" style={{ borderTop: '1px solid #1A2840' }}>
                <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>
                  {agent.results}
                </span>
                <span className="font-body text-xs mr-1" style={{ color: '#475569' }}>نتيجة</span>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ==================== Tab 2: Node Graph ====================

function NodeGraphTab() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 600;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Grid background
    const gridGroup = svg.append('g').attr('class', 'grid');
    for (let x = 0; x < width; x += 40) {
      for (let y = 0; y < height; y += 40) {
        gridGroup
          .append('circle')
          .attr('cx', x)
          .attr('cy', y)
          .attr('r', 0.5)
          .attr('fill', '#1A2840')
          .attr('opacity', 0.3);
      }
    }

    // Create deep copies for D3 mutation
    const nodes: GraphNode[] = GRAPH_NODES.map((n) => ({ ...n }));
    const links: GraphLink[] = GRAPH_LINKS.map((l) => ({ ...l }));

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d: any) => d.id)
          .distance((d: any) => 150 - (d.strength || 0) * 50)
      )
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    // Draw links
    const linkGroup = svg.append('g');
    const linkElements = linkGroup
      .selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', (d: any) => {
        if (d.strength >= 0.8) return '#3B82F6';
        if (d.strength >= 0.4) return '#06B6D4';
        return '#475569';
      })
      .attr('stroke-width', (d: any) => {
        if (d.strength >= 0.8) return 2;
        if (d.strength >= 0.4) return 1.5;
        return 1;
      })
      .attr('stroke-opacity', (d: any) => {
        if (d.strength >= 0.8) return 0.6;
        if (d.strength >= 0.4) return 0.4;
        return 0.2;
      })
      .attr('stroke-linecap', 'round');

    // Draw nodes
    const nodeGroup = svg.append('g');
    const nodeElements = nodeGroup
      .selectAll('g')
      .data(nodes)
      .enter()
      .append('g')
      .style('cursor', 'pointer')
      .on('mouseenter', (_event: any, d: any) => setHoveredNode(d.id))
      .on('mouseleave', () => setHoveredNode(null))
      .on('click', (_event: any, d: any) => setSelectedNode(d))
      .call(
        d3
          .drag<any, any>()
          .on('start', (event: any, d: any) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event: any, d: any) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event: any, d: any) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    // Node circles
    nodeElements
      .append('circle')
      .attr('r', (d: any) => {
        if (d.suspicion >= 0.9) return 20;
        if (d.suspicion >= 0.6) return 14;
        return 10;
      })
      .attr('fill', '#0A111D')
      .attr('stroke', (d: any) => {
        if (d.suspicion >= 0.9) return '#EF4444';
        if (d.suspicion >= 0.6) return '#3B82F6';
        return '#475569';
      })
      .attr('stroke-width', (d: any) => {
        if (d.suspicion >= 0.9) return 3;
        if (d.suspicion >= 0.6) return 2;
        return 1;
      })
      .attr('class', (d: any) => `node-${d.id}`);

    // Glow for critical node
    nodeElements
      .filter((d: any) => d.suspicion >= 0.9)
      .append('circle')
      .attr('r', 26)
      .attr('fill', 'none')
      .attr('stroke', '#EF4444')
      .attr('stroke-width', 1)
      .attr('opacity', 0.3)
      .append('animate')
      .attr('attributeName', 'r')
      .attr('values', '24;28;24')
      .attr('dur', '2s')
      .attr('repeatCount', 'indefinite');

    // Labels
    nodeElements
      .append('text')
      .text((d: any) => d.label)
      .attr('text-anchor', 'middle')
      .attr('dy', (d: any) => {
        if (d.suspicion >= 0.9) return 36;
        if (d.suspicion >= 0.6) return 28;
        return 22;
      })
      .attr('fill', (d: any) => {
        if (d.suspicion >= 0.9) return '#EF4444';
        if (d.suspicion >= 0.6) return '#94A3B8';
        return '#475569';
      })
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-size', (d: any) => {
        if (d.suspicion >= 0.9) return '12px';
        if (d.suspicion >= 0.6) return '11px';
        return '10px';
      });

    // Tick
    simulation.on('tick', () => {
      linkElements
        .attr('x1', (d: any) => (typeof d.source === 'object' ? d.source.x : 0))
        .attr('y1', (d: any) => (typeof d.source === 'object' ? d.source.y : 0))
        .attr('x2', (d: any) => (typeof d.target === 'object' ? d.target.x : 0))
        .attr('y2', (d: any) => (typeof d.target === 'object' ? d.target.y : 0));

      nodeElements.attr('transform', (d: any) => `translate(${d.x || 0},${d.y || 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, []);

  // Highlight connected links on hover
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);

    svg.selectAll('line').attr('stroke-opacity', (d: any) => {
      if (!hoveredNode) {
        if (d.strength >= 0.8) return 0.6;
        if (d.strength >= 0.4) return 0.4;
        return 0.2;
      }
      const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
      const targetId = typeof d.target === 'object' ? d.target.id : d.target;
      if (sourceId === hoveredNode || targetId === hoveredNode) return 1;
      return 0.1;
    });

    svg.selectAll('line').attr('stroke-width', (d: any) => {
      if (!hoveredNode) {
        if (d.strength >= 0.8) return 2;
        if (d.strength >= 0.4) return 1.5;
        return 1;
      }
      const sourceId = typeof d.source === 'object' ? d.source.id : d.source;
      const targetId = typeof d.target === 'object' ? d.target.id : d.target;
      if (sourceId === hoveredNode || targetId === hoveredNode) return 3;
      return 1;
    });
  }, [hoveredNode]);

  return (
    <div className="relative h-full flex" ref={containerRef}>
      <svg ref={svgRef} className="w-full h-full" style={{ minHeight: 500 }} />

      {/* Legend */}
      <div
        className="absolute top-4 left-4 rounded-xl p-3 flex flex-col gap-2"
        style={{ background: 'rgba(10, 17, 29, 0.9)', border: '1px solid #1A2840' }}
      >
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full" style={{ background: '#EF4444', border: '2px solid #EF4444' }} />
          <span className="font-body text-xs" style={{ color: '#94A3B8' }}>حرج</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full" style={{ background: '#0A111D', border: '2px solid #3B82F6' }} />
          <span className="font-body text-xs" style={{ color: '#94A3B8' }}>مشتبه</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full" style={{ background: '#0A111D', border: '2px solid #475569' }} />
          <span className="font-body text-xs" style={{ color: '#94A3B8' }}>عادي</span>
        </div>
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ x: 360, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 360, opacity: 0 }}
            transition={{ duration: 0.3, ease: easeEnter }}
            className="absolute top-0 left-0 h-full w-80 overflow-y-auto"
            style={{ background: '#0A111D', borderLeft: '1px solid #1A2840', zIndex: 20 }}
          >
            <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid #1A2840' }}>
              <span className="font-mono text-base font-medium" style={{ color: '#3B82F6' }}>
                {selectedNode.phone}
              </span>
              <button
                onClick={() => setSelectedNode(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-[#121C2B]"
              >
                <X className="w-4 h-4" style={{ color: '#94A3B8' }} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>المعلومات الأساسية</h4>
                <div className="space-y-2">
                  {[
                    { label: 'المالك', value: 'غير معروف' },
                    { label: 'الموقع', value: 'بغداد / الشامية' },
                    { label: 'المشغل', value: 'آسياسيل' },
                    { label: 'تاريخ التسجيل', value: '2023-05-15' },
                  ].map((item) => (
                    <div key={item.label} className="flex justify-between">
                      <span className="font-body text-xs" style={{ color: '#475569' }}>{item.label}</span>
                      <span className="font-body text-xs" style={{ color: '#F8FAFC' }}>{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ borderTop: '1px solid #1A2840' }} className="pt-4">
                <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>إحصائيات المكالمات</h4>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'إجمالي', value: '47' },
                    { label: 'مدة', value: '3:45 س' },
                    { label: 'جهات', value: '5' },
                    { label: 'متوسط', value: '4:48 د' },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg p-2" style={{ background: '#121C2B' }}>
                      <span className="font-body text-xs block" style={{ color: '#475569' }}>{s.label}</span>
                      <span className="font-display text-sm font-semibold" style={{ color: '#F8FAFC' }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ borderTop: '1px solid #1A2840' }} className="pt-4">
                <h4 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>العلامات</h4>
                <div className="flex flex-wrap gap-1">
                  {['مشتبه', 'محظور', 'مرتبط بقضية أخرى'].map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md text-xs"
                      style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


// ==================== Tab 3: Timeline ====================

function TimelineTab() {
  return (
    <div className="p-6 h-full overflow-auto" dir="rtl">
      <div className="relative max-w-3xl mx-auto">
        {/* Vertical line */}
        <div
          className="absolute top-0 bottom-0 w-0.5"
          style={{
            right: 60,
            background: 'linear-gradient(to bottom, #3B82F6, #06B6D4)',
          }}
        />

        {TIMELINE_EVENTS.map((event, i) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05, ease: easeEnter }}
            className="relative flex items-start mb-6"
          >
            {/* Timeline dot */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.2, delay: i * 0.05 + 0.1, ease: [0.34, 1.56, 0.64, 1] as [number, number, number, number] }}
              className="absolute z-10 w-3 h-3 rounded-full"
              style={{
                right: 55,
                top: 20,
                background: event.caseName === 'الشامية' ? '#3B82F6' : '#06B6D4',
                boxShadow: `0 0 8px ${event.caseName === 'الشامية' ? '#3B82F6' : '#06B6D4'}40`,
              }}
            />

            {/* Connector line */}
            <div
              className="absolute h-px top-6"
              style={{
                right: 68,
                width: 52,
                background: '#1A2840',
              }}
            />

            {/* Card */}
            <div
              className="mr-28 rounded-xl p-4 w-80 transition-all duration-200 hover:border-[#243A5C]"
              style={{
                background: '#0D1420',
                border: '1px solid #1A2840',
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs" style={{ color: '#06B6D4' }}>{event.time}</span>
                <span
                  className="px-2 py-0.5 rounded text-xs font-medium"
                  style={{
                    background: event.caseName === 'الشامية' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(6, 182, 212, 0.1)',
                    color: event.caseName === 'الشامية' ? '#3B82F6' : '#06B6D4',
                  }}
                >
                  {event.caseName}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mb-2">
                <Phone className="w-3.5 h-3.5" style={{ color: '#3B82F6' }} />
                <span className="font-mono text-sm" style={{ color: '#F8FAFC' }}>
                  {event.from} → {event.to}
                </span>
              </div>
              <div className="flex items-center gap-3 mb-2">
                <span className="font-body text-xs" style={{ color: '#94A3B8' }}>المدة: {event.duration}</span>
                <span className="font-body text-xs" style={{ color: '#475569' }}>الوكيل: #{event.agentId}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-xs"
                    style={{
                      background: tag === 'مشتبه' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                      color: tag === 'مشتبه' ? '#EF4444' : '#3B82F6',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ==================== Tab 4: Flagged Items ====================

function FlaggedTab() {
  const [expandedId, setExpandedId] = useState<number | null>(1);
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'severity'>('newest');

  const filtered = useMemo(() => {
    let items = severityFilter === 'all' ? FLAGGED_ITEMS : FLAGGED_ITEMS.filter((f) => f.severity === severityFilter);
    if (sortBy === 'severity') {
      const order: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
      items = [...items].sort((a, b) => order[a.severity] - order[b.severity]);
    }
    return items;
  }, [severityFilter, sortBy]);

  const severityFilters: { key: Severity | 'all'; label: string }[] = [
    { key: 'all', label: 'الكل' },
    { key: 'critical', label: 'حرج' },
    { key: 'high', label: 'مرتفع' },
    { key: 'medium', label: 'متوسط' },
    { key: 'low', label: 'منخفض' },
  ];

  return (
    <div className="p-6 h-full overflow-auto">
      {/* Filter + Sort bar */}
      <div className="flex items-center justify-between mb-6 pb-4" style={{ borderBottom: '1px solid #1A2840' }}>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4" style={{ color: '#475569' }} />
          {severityFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setSeverityFilter(f.key)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={
                severityFilter === f.key
                  ? { background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }
                  : { background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }
              }
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpDown className="w-4 h-4" style={{ color: '#475569' }} />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'severity')}
            className="h-9 px-3 rounded-lg text-xs font-medium outline-none"
            style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
          >
            <option value="newest">الأحدث</option>
            <option value="severity">الأعلى خطورة</option>
          </select>
        </div>
      </div>

      {/* Flagged items list */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, delay: i * 0.05, ease: easeEnter }}
              className="rounded-xl overflow-hidden transition-all duration-200 hover:border-[#243A5C]"
              style={{ background: '#0D1420', border: '1px solid #1A2840' }}
            >
              {/* Collapsed header */}
              <div
                className="p-4 flex items-start gap-4 cursor-pointer"
                onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
              >
                <div className="flex items-center gap-2 shrink-0 mt-0.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: SEVERITY_COLORS[item.severity] }}
                  />
                  <span
                    className="font-body text-xs font-medium"
                    style={{ color: SEVERITY_COLORS[item.severity] }}
                  >
                    {SEVERITY_LABELS_AR[item.severity]}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-body text-sm font-semibold" style={{ color: '#F8FAFC' }}>{item.title}</h4>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="font-body text-xs" style={{ color: '#475569' }}>الوكيل #{item.agentId}</span>
                    <span className="font-body text-xs" style={{ color: '#475569' }}>{item.time}</span>
                    <span className="font-mono text-xs" style={{ color: '#475569' }}>{item.caseId}</span>
                  </div>
                </div>
                <button className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-[#121C2B]">
                  {expandedId === item.id ? (
                    <ChevronUp className="w-4 h-4" style={{ color: '#94A3B8' }} />
                  ) : (
                    <ChevronDown className="w-4 h-4" style={{ color: '#94A3B8' }} />
                  )}
                </button>
              </div>

              {/* Expanded content */}
              <AnimatePresence>
                {expandedId === item.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: easeSmooth }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 pt-2" style={{ borderTop: '1px solid #1A2840' }}>
                      {/* Stats table row */}
                      <div className="grid grid-cols-4 gap-4 mb-4 py-3" style={{ borderBottom: '1px solid #1A2840' }}>
                        <div>
                          <span className="font-body text-xs block mb-1" style={{ color: '#475569' }}>IMEI</span>
                          <span className="font-mono text-xs" style={{ color: '#F8FAFC' }}>{item.imei}</span>
                        </div>
                        <div>
                          <span className="font-body text-xs block mb-1" style={{ color: '#475569' }}>المواقع</span>
                          <span className="font-body text-xs" style={{ color: '#F8FAFC' }}>{item.locations}</span>
                        </div>
                        <div>
                          <span className="font-body text-xs block mb-1" style={{ color: '#475569' }}>ارتباطات</span>
                          <span className="font-mono text-xs" style={{ color: '#F8FAFC' }}>{item.crossRefs}</span>
                        </div>
                        <div>
                          <span className="font-body text-xs block mb-1" style={{ color: '#475569' }}>نقطة الخطر</span>
                          <span
                            className="font-display text-sm font-semibold"
                            style={{ color: item.riskScore >= 80 ? '#EF4444' : item.riskScore >= 50 ? '#F59E0B' : '#3B82F6' }}
                          >
                            {item.riskScore}
                          </span>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>الوصف</h5>
                        <p className="font-body text-sm leading-relaxed" style={{ color: '#94A3B8' }}>{item.description}</p>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-body text-xs font-semibold mb-2" style={{ color: '#475569' }}>الأدلة</h5>
                        <ul className="space-y-1">
                          {item.evidence.map((ev, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="w-1 h-1 rounded-full mt-2 shrink-0" style={{ background: '#3B82F6' }} />
                              <span className="font-body text-sm" style={{ color: '#94A3B8' }}>{ev}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                        >
                          تجاهل
                        </button>
                        <button
                          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
                        >
                          تعيين للمراجعة
                        </button>
                        <button
                          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 hover:brightness-110"
                          style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
                        >
                          إنشاء تنبيه
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ==================== Tab 5: AI Conversation ====================

function ConversationTab() {
  const [messages, setMessages] = useState<ChatMessage[]>(CHAT_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = { id: Date.now(), sender: 'user', text: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const aiResponse: ChatMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: `تم تحليل استفسارك حول "${userMsg.text}". بناءً على البيانات المتاحة، الرقم 7826963756 يظل العقدة المركزية الأكثر خطورة في الشبكة مع 47 مكالمة مشتركة ودرجة ارتباط 0.92.`,
      };
      setMessages((prev) => [...prev, aiResponse]);
    }, 1500);
  }, [input]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 flex items-center gap-3 shrink-0" style={{ borderBottom: '1px solid #1A2840' }}>
        <Bot className="w-5 h-5" style={{ color: '#3B82F6' }} />
        <span className="font-body text-sm font-semibold" style={{ color: '#F8FAFC' }}>تحليل الذكاء الاصطناعي — CDR-1024</span>
      </div>

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, x: msg.sender === 'ai' ? -10 : 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, ease: easeSmooth }}
              className={`flex ${msg.sender === 'ai' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className="max-w-[80%] px-4 py-3"
                style={
                  msg.sender === 'ai'
                    ? {
                        background: '#121C2B',
                        border: '1px solid #1A2840',
                        borderRadius: '12px 12px 12px 4px',
                      }
                    : {
                        background: 'rgba(59, 130, 246, 0.1)',
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        borderRadius: '12px 12px 4px 12px',
                      }
                }
              >
                <div className="flex items-center gap-2 mb-1">
                  {msg.sender === 'ai' ? (
                    <Bot className="w-4 h-4" style={{ color: '#3B82F6' }} />
                  ) : (
                    <User className="w-4 h-4" style={{ color: '#06B6D4' }} />
                  )}
                  <span
                    className="font-body text-xs font-medium"
                    style={{ color: msg.sender === 'ai' ? '#3B82F6' : '#06B6D4' }}
                  >
                    {msg.sender === 'ai' ? 'النظام' : 'المحقق'}
                  </span>
                </div>
                <p className="font-body text-sm leading-relaxed" style={{ color: '#F8FAFC' }}>{msg.text}</p>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {msg.actions.map((action) => (
                      <button
                        key={action}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
                        style={{
                          background: 'rgba(59, 130, 246, 0.1)',
                          border: '1px solid rgba(59, 130, 246, 0.2)',
                          color: '#3B82F6',
                        }}
                      >
                        {action === 'عرض على الشبكة' ? <Network className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {action}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Typing indicator */}
        <AnimatePresence>
          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-start"
            >
              <div
                className="px-4 py-3 flex items-center gap-2"
                style={{ background: '#121C2B', border: '1px solid #1A2840', borderRadius: '12px 12px 12px 4px' }}
              >
                <Bot className="w-4 h-4" style={{ color: '#3B82F6' }} />
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="w-2 h-2 rounded-full"
                      style={{ background: '#3B82F6' }}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input bar */}
      <div className="px-5 py-3 flex items-center gap-3 shrink-0" style={{ borderTop: '1px solid #1A2840' }}>
        <button
          className="w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200"
          style={{ background: '#121C2B', border: '1px solid #1A2840', color: '#94A3B8' }}
        >
          <Mic className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="اكتب سؤالك هنا..."
          className="flex-1 h-10 px-4 rounded-full text-sm outline-none transition-all duration-200 focus:border-[#3B82F6]"
          style={{
            background: '#121C2B',
            border: '1px solid #1A2840',
            color: '#F8FAFC',
          }}
        />
        <button
          onClick={handleSend}
          className="w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:brightness-110 active:scale-95"
          style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)', color: '#F8FAFC' }}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// Main Analysis Page
// ------------------------------------------------------------------

export default function Analysis() {
  const [activeTab, setActiveTab] = useState<TabId>('agents');
  const tabBarRef = useRef<HTMLDivElement>(null);

  return (
    <div className="h-full flex flex-col" dir="rtl" style={{ background: '#050B14' }}>
      <CaseInfoBar />

      {/* Tab Bar */}
      <div
        ref={tabBarRef}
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
                  layoutId="activeTabIndicator"
                  className="absolute bottom-0 left-5 right-5 h-0.5"
                  style={{
                    background: 'linear-gradient(to right, #3B82F6, #06B6D4)',
                  }}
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
            {activeTab === 'agents' && <AgentsTab />}
            {activeTab === 'nodegraph' && <NodeGraphTab />}
            {activeTab === 'timeline' && <TimelineTab />}
            {activeTab === 'flagged' && <FlaggedTab />}
            {activeTab === 'conversation' && <ConversationTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
