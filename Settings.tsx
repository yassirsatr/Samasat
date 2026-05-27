import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  SlidersHorizontal,
  Link2,
  Palette,
  Shield,
  Check,
  Moon,
  Sun,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type SectionId = 'datasources' | 'thresholds' | 'integrations' | 'appearance' | 'security';

/* ------------------------------------------------------------------ */
/*  Animation helpers                                                  */
/* ------------------------------------------------------------------ */

const easeEnter = [0, 0, 0.2, 1] as [number, number, number, number];

/* ------------------------------------------------------------------ */
/*  Toggle Switch Component                                            */
/* ------------------------------------------------------------------ */

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className="relative w-11 h-6 rounded-full transition-all duration-200 flex-shrink-0"
      style={{
        background: checked ? 'linear-gradient(135deg, #3B82F6, #06B6D4)' : '#1A2840',
      }}
    >
      <motion.div
        animate={{ x: checked ? 20 : 2 }}
        transition={{ duration: 0.2, ease: easeEnter }}
        className="absolute top-1 w-4 h-4 rounded-full"
        style={{ background: '#F8FAFC' }}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Slider Component                                                   */
/* ------------------------------------------------------------------ */

function SettingSlider({
  value,
  min,
  max,
  step,
  onChange,
  suffix = '',
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="flex items-center gap-4">
      <div className="flex-1 relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-2 rounded-full appearance-none cursor-pointer slider-input"
          style={{
            background: `linear-gradient(to right, #3B82F6 0%, #06B6D4 ${percentage}%, #121C2B ${percentage}%, #121C2B 100%)`,
            outline: 'none',
          }}
        />
      </div>
      <span
        className="font-mono text-xl font-semibold w-16 text-center flex-shrink-0"
        style={{
          background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
      >
        {value.toFixed(step < 1 ? 2 : 0)}{suffix}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Setting Row Component                                              */
/* ------------------------------------------------------------------ */

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 py-5 px-5"
      style={{ borderBottom: '1px solid #1A2840' }}
    >
      <div className="flex-1 min-w-0">
        <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
          {label}
        </h4>
        <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
          {description}
        </p>
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings Card Component                                            */
/* ------------------------------------------------------------------ */

function SettingsCard({
  title,
  description,
  children,
  delay = 0,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay, ease: easeEnter }}
      className="rounded-xl overflow-hidden mb-5"
      style={{
        background: '#0D1420',
        border: '1px solid #1A2840',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
      }}
    >
      <div className="px-5 pt-5 pb-3">
        <h3 className="font-body text-lg font-semibold" style={{ color: '#F8FAFC' }}>
          {title}
        </h3>
        <p className="font-body text-sm mt-1" style={{ color: '#475569' }}>
          {description}
        </p>
      </div>
      <div>{children}</div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Settings Page                                                 */
/* ------------------------------------------------------------------ */

/* ── Slider CSS (injected since we can't modify index.css) ── */

function SliderStyles() {
  return (
    <style>{`
      .slider-input::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #3B82F6;
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.4);
        cursor: pointer;
        border: 2px solid #F8FAFC;
      }
      .slider-input::-moz-range-thumb {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #3B82F6;
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.4);
        cursor: pointer;
        border: 2px solid #F8FAFC;
      }
    `}</style>
  );
}

export default function Settings() {
  const [activeSection, setActiveSection] = useState<SectionId>('datasources');

  /* Data Sources State */
  const [zainEnabled, setZainEnabled] = useState(true);
  const [asiacellEnabled, setAsiacellEnabled] = useState(true);
  const [korekEnabled, setKorekEnabled] = useState(false);

  /* Thresholds State */
  const [activeThreshold, setActiveThreshold] = useState(20);
  const [warningThreshold, setWarningThreshold] = useState(10);
  const [correlationThreshold, setCorrelationThreshold] = useState(0.5);

  /* Integrations State */
  const [truecallerKey, setTruecallerKey] = useState('tk_live_xxxxxxxxxxxxxxxx');
  const [googleMapsKey, setGoogleMapsKey] = useState('gm_api_xxxxxxxxxxxxxxx');

  /* Appearance State */
  const [darkMode, setDarkMode] = useState(true);

  /* Security State */
  const [sessionTimeout, setSessionTimeout] = useState(30);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);

  const sidebarItems: { id: SectionId; icon: typeof Database; label: string }[] = [
    { id: 'datasources', icon: Database, label: 'مصادر البيانات' },
    { id: 'thresholds', icon: SlidersHorizontal, label: 'عتبات الوكلاء' },
    { id: 'integrations', icon: Link2, label: 'التكامل' },
    { id: 'appearance', icon: Palette, label: 'المظهر' },
    { id: 'security', icon: Shield, label: 'الأمان' },
  ];

  const handleSectionChange = useCallback((id: SectionId) => {
    setActiveSection(id);
  }, []);

  return (
    <>
      <SliderStyles />
      <div className="p-6 lg:p-8" style={{ direction: 'rtl' }}>
      {/* ── Page Title ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: easeEnter }}
        className="mb-8"
      >
        <h1 className="font-display text-3xl font-semibold" style={{ color: '#F8FAFC' }}>
          إعدادات النظام
        </h1>
        <p className="font-body text-sm mt-1" style={{ color: '#475569' }}>
          System Configuration
        </p>
      </motion.div>

      {/* ── Two Column Layout ── */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* ── Settings Sidebar ── */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: easeEnter }}
          className="lg:w-60 flex-shrink-0"
        >
          <div
            className="rounded-xl p-2"
            style={{
              background: '#0A111D',
              border: '1px solid #1A2840',
            }}
          >
            {sidebarItems.map((item, i) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.2, ease: easeEnter }}
                  onClick={() => handleSectionChange(item.id)}
                  className="relative w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200"
                  style={{
                    background: isActive ? '#121C2B' : 'transparent',
                  }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="settings-active-indicator"
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-l-full"
                      style={{
                        background: 'linear-gradient(to bottom, #3B82F6, #06B6D4)',
                      }}
                    />
                  )}
                  <Icon
                    className="w-[18px] h-[18px] flex-shrink-0"
                    style={{ color: isActive ? '#3B82F6' : '#475569' }}
                  />
                  <span
                    className="font-body text-sm font-medium"
                    style={{ color: isActive ? '#F8FAFC' : '#94A3B8' }}
                  >
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* ── Settings Content ── */}
        <div className="flex-1 min-w-0">
          {/* ── Data Sources ── */}
          {activeSection === 'datasources' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsCard
                title="مصادر البيانات"
                description="إدارة مصادر بيانات CDR والاتصال بأنظمة الطرف الثالث"
                delay={0}
              >
                <SettingRow
                  label="ZAIN"
                  description="مشغل شبكة ZAIN العراق — بيانات CDR والموقع"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex items-center gap-1.5 font-mono text-xs font-medium"
                      style={{ color: zainEnabled ? '#10B981' : '#475569' }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: zainEnabled ? '#10B981' : '#475569' }}
                      />
                      {zainEnabled ? 'متصل' : 'غير متصل'}
                    </span>
                    <ToggleSwitch checked={zainEnabled} onChange={() => setZainEnabled(!zainEnabled)} />
                  </div>
                </SettingRow>

                <SettingRow
                  label="Asiacell"
                  description="مشغل شبكة Asiacell — بيانات CDR والرسائل"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex items-center gap-1.5 font-mono text-xs font-medium"
                      style={{ color: asiacellEnabled ? '#10B981' : '#475569' }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: asiacellEnabled ? '#10B981' : '#475569' }}
                      />
                      {asiacellEnabled ? 'متصل' : 'غير متصل'}
                    </span>
                    <ToggleSwitch checked={asiacellEnabled} onChange={() => setAsiacellEnabled(!asiacellEnabled)} />
                  </div>
                </SettingRow>

                <SettingRow
                  label="Korek"
                  description="مشغل شبكة Korek — بيانات CDR والموقع الجغرافي"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex items-center gap-1.5 font-mono text-xs font-medium"
                      style={{ color: korekEnabled ? '#10B981' : '#475569' }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: korekEnabled ? '#10B981' : '#475569' }}
                      />
                      {korekEnabled ? 'متصل' : 'غير متصل'}
                    </span>
                    <ToggleSwitch checked={korekEnabled} onChange={() => setKorekEnabled(!korekEnabled)} />
                  </div>
                </SettingRow>

                <div className="px-5 py-4">
                  <button
                    className="flex items-center gap-2 h-9 px-4 rounded-lg font-body text-sm font-medium transition-all duration-200 hover:brightness-110"
                    style={{
                      background: '#121C2B',
                      border: '1px solid #1A2840',
                      color: '#94A3B8',
                    }}
                  >
                    <span className="text-sm">+</span>
                    إضافة مصدر
                  </button>
                </div>
              </SettingsCard>
            </motion.div>
          )}

          {/* ── Agent Thresholds ── */}
          {activeSection === 'thresholds' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsCard
                title="عتبات سلوك الوكلاء"
                description="تحديد معايير اكتشاف الأنماط المشبوهة وتوزيع الوكلاء"
                delay={0}
              >
                <div className="px-5 py-5" style={{ borderBottom: '1px solid #1A2840' }}>
                  <div className="mb-4">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      عتبة الوكلاء النشطين
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      عدد الوكلاء النشطين اللازم لبدء التحليل المكثف
                    </p>
                  </div>
                  <SettingSlider
                    value={activeThreshold}
                    min={5}
                    max={100}
                    step={1}
                    onChange={setActiveThreshold}
                  />
                </div>

                <div className="px-5 py-5" style={{ borderBottom: '1px solid #1A2840' }}>
                  <div className="mb-4">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      عتبة التنبيه
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      عدد المكالمات في الساعة الواحدة ليعتبر النمط مشبوهاً
                    </p>
                  </div>
                  <SettingSlider
                    value={warningThreshold}
                    min={5}
                    max={50}
                    step={1}
                    onChange={setWarningThreshold}
                  />
                </div>

                <div className="px-5 py-5">
                  <div className="mb-4">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      عتبة التداخل بين القضايا
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      درجة التشابه المطلوبة لإنشاء ربط بين قضيتين (0.1 — 1.0)
                    </p>
                  </div>
                  <SettingSlider
                    value={correlationThreshold}
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    onChange={setCorrelationThreshold}
                    suffix=""
                  />
                </div>
              </SettingsCard>
            </motion.div>
          )}

          {/* ── Integrations ── */}
          {activeSection === 'integrations' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsCard
                title="التكامل"
                description="إعدادات الربط مع خدمات الطرف الثالث"
                delay={0}
              >
                <div className="px-5 py-5" style={{ borderBottom: '1px solid #1A2840' }}>
                  <div className="mb-3">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      Truecaller API
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      مفتاح API لخدمة Truecaller — التعرف على الأرقام المجهولة
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={truecallerKey}
                      onChange={(e) => setTruecallerKey(e.target.value)}
                      className="flex-1 h-10 px-4 rounded-lg font-mono text-sm outline-none"
                      style={{
                        background: '#121C2B',
                        border: '1px solid #1A2840',
                        color: '#F8FAFC',
                      }}
                    />
                    <button
                      className="h-10 px-4 rounded-lg font-body text-xs font-medium transition-all duration-200 hover:brightness-110"
                      style={{
                        background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                        color: '#F8FAFC',
                      }}
                    >
                      اختبار
                    </button>
                  </div>
                </div>

                <div className="px-5 py-5">
                  <div className="mb-3">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      Google Maps API
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      مفتاح API لخرائط Google — عرض المواقع الجغرافية
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={googleMapsKey}
                      onChange={(e) => setGoogleMapsKey(e.target.value)}
                      className="flex-1 h-10 px-4 rounded-lg font-mono text-sm outline-none"
                      style={{
                        background: '#121C2B',
                        border: '1px solid #1A2840',
                        color: '#F8FAFC',
                      }}
                    />
                    <button
                      className="h-10 px-4 rounded-lg font-body text-xs font-medium transition-all duration-200 hover:brightness-110"
                      style={{
                        background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                        color: '#F8FAFC',
                      }}
                    >
                      اختبار
                    </button>
                  </div>
                </div>
              </SettingsCard>
            </motion.div>
          )}

          {/* ── Appearance ── */}
          {activeSection === 'appearance' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsCard
                title="المظهر"
                description="تخصيص مظهر واجهة المنصة"
                delay={0}
              >
                <SettingRow
                  label="الوضع المظلم"
                  description="تفعيل المظهر الداكن للواجهة"
                >
                  <div className="flex items-center gap-3">
                    {darkMode ? (
                      <Moon className="w-4 h-4" style={{ color: '#3B82F6' }} />
                    ) : (
                      <Sun className="w-4 h-4" style={{ color: '#F59E0B' }} />
                    )}
                    <ToggleSwitch checked={darkMode} onChange={() => setDarkMode(!darkMode)} />
                  </div>
                </SettingRow>

                <div className="px-5 py-5">
                  <h4 className="font-body text-sm font-medium mb-3" style={{ color: '#F8FAFC' }}>
                    لون التمييز
                  </h4>
                  <div className="flex items-center gap-3">
                    {[
                      { color: '#3B82F6', label: 'أزرق' },
                      { color: '#06B6D4', label: 'سماوي' },
                      { color: '#EF4444', label: 'أحمر' },
                      { color: '#10B981', label: 'أخضر' },
                    ].map((c) => (
                      <button
                        key={c.color}
                        className="group flex flex-col items-center gap-2"
                      >
                        <div
                          className="w-10 h-10 rounded-full transition-all duration-200 group-hover:scale-110"
                          style={{
                            background: c.color,
                            boxShadow: c.color === '#3B82F6' ? '0 0 0 2px #F8FAFC, 0 0 0 4px #3B82F6' : 'none',
                          }}
                        />
                        <span className="font-body text-xs" style={{ color: '#94A3B8' }}>
                          {c.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </SettingsCard>
            </motion.div>
          )}

          {/* ── Security ── */}
          {activeSection === 'security' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <SettingsCard
                title="الأمان"
                description="إعدادات الأمان والمصادقة وجلسات المستخدم"
                delay={0}
              >
                <div className="px-5 py-5" style={{ borderBottom: '1px solid #1A2840' }}>
                  <div className="mb-4">
                    <h4 className="font-body text-sm font-medium" style={{ color: '#F8FAFC' }}>
                      مهلة الجلسة
                    </h4>
                    <p className="font-body text-xs mt-1" style={{ color: '#475569' }}>
                      مدة انتهاء الجلسة بعد فترة الخمول (بالدقائق)
                    </p>
                  </div>
                  <SettingSlider
                    value={sessionTimeout}
                    min={5}
                    max={120}
                    step={5}
                    onChange={setSessionTimeout}
                    suffix="د"
                  />
                </div>

                <SettingRow
                  label="المصادقة الثنائية"
                  description="تفعيل 2FA لتسجيل الدخول باستخدام رمز إضافي"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex items-center gap-1.5 font-mono text-xs font-medium"
                      style={{ color: twoFactorEnabled ? '#10B981' : '#475569' }}
                    >
                      {twoFactorEnabled && <Check className="w-3 h-3" />}
                      {twoFactorEnabled ? 'مفعل' : 'معطل'}
                    </span>
                    <ToggleSwitch
                      checked={twoFactorEnabled}
                      onChange={() => setTwoFactorEnabled(!twoFactorEnabled)}
                    />
                  </div>
                </SettingRow>

                <div className="px-5 py-5">
                  <h4 className="font-body text-sm font-medium mb-3" style={{ color: '#F8FAFC' }}>
                    سجل الأمان
                  </h4>
                  <div
                    className="rounded-lg overflow-hidden"
                    style={{
                      background: '#121C2B',
                      border: '1px solid #1A2840',
                    }}
                  >
                    {[
                      { time: '2025-01-30 10:42:23', event: 'تسجيل دخول ناجح', detail: 'admin@hawk-eye.ai — IP 192.168.1.45' },
                      { time: '2025-01-30 09:15:00', event: 'رفع ملف CDR', detail: 'CDR-2025-0130_data.csv — 2.4 MB' },
                      { time: '2025-01-29 16:30:12', event: 'تغيير عتبة', detail: 'Active Threshold: 15 → 20' },
                      { time: '2025-01-29 14:22:45', event: 'إنشاء تقرير', detail: 'CDR-LINK-001 — ربط 3 قضايا' },
                    ].map((log, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 px-4 py-3"
                        style={{ borderBottom: i < 3 ? '1px solid #1A2840' : 'none' }}
                      >
                        <span className="font-mono text-xs flex-shrink-0" style={{ color: '#475569', width: 130 }}>
                          {log.time}
                        </span>
                        <div className="min-w-0">
                          <p className="font-body text-xs font-medium" style={{ color: '#94A3B8' }}>
                            {log.event}
                          </p>
                          <p className="font-mono text-xs mt-0.5" style={{ color: '#475569' }}>
                            {log.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SettingsCard>
            </motion.div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
