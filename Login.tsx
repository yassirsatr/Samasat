import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Shield,
  QrCode,
  X,
  Loader2,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Agent Swarm Canvas — 2D particle orbit system                      */
/* ------------------------------------------------------------------ */

function AgentSwarmBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const agentsRef = useRef<
    { x: number; y: number; vx: number; vy: number; r: number; opacity: number; phase: number }[]
  >([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Initialize 120 orbiting agents (subtle for login bg)
    const count = 120;
    agentsRef.current = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const radius = 100 + Math.random() * 250;
      const cx = canvas.width * 0.55;
      const cy = canvas.height * 0.5;
      return {
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: 1.5 + Math.random() * 1,
        opacity: 0.15 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let time = 0;
    const animate = () => {
      time += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width * 0.55;
      const cy = canvas.height * 0.5;

      agentsRef.current.forEach((agent, i) => {
        // Elliptical orbit + gentle wander
        const orbitSpeed = 0.002 + (i % 5) * 0.0005;
        const orbitR = 120 + (i % 7) * 35;
        const baseX = cx + Math.cos(time * orbitSpeed + agent.phase) * orbitR;
        const baseY = cy + Math.sin(time * orbitSpeed * 0.8 + agent.phase) * orbitR * 0.75;

        agent.x += (baseX - agent.x) * 0.02 + agent.vx;
        agent.y += (baseY - agent.y) * 0.02 + agent.vy;

        // Wrap velocities
        if (Math.abs(agent.vx) > 0.3) agent.vx *= 0.9;
        if (Math.abs(agent.vy) > 0.3) agent.vy *= 0.9;

        // Draw
        ctx.beginPath();
        ctx.arc(agent.x, agent.y, agent.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(6, 182, 212, ${agent.opacity})`;
        ctx.fill();

        // Trail for some agents
        if (i % 7 === 0) {
          ctx.beginPath();
          ctx.arc(
            agent.x - agent.vx * 8,
            agent.y - agent.vy * 8,
            agent.r * 0.6,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = `rgba(6, 182, 212, ${agent.opacity * 0.3})`;
          ctx.fill();
        }
      });

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 1, width: '100%', height: '100%' }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Globe Glow — CSS radial effect                                     */
/* ------------------------------------------------------------------ */

function GlobeGlow() {
  return (
    <div
      className="fixed pointer-events-none"
      style={{
        zIndex: 0,
        left: '55%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: 500,
        height: 500,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6, 182, 212, 0.08) 0%, rgba(59, 130, 246, 0.04) 40%, transparent 70%)',
        boxShadow: '0 0 120px rgba(6, 182, 212, 0.06)',
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Login States                                                       */
/* ------------------------------------------------------------------ */

type LoginState = 'idle' | 'loading' | 'error' | 'success';
type AltLogin = null | 'smartcard' | 'qr';

const easeEnter = [0, 0, 0.2, 1] as [number, number, number, number];

/* ------------------------------------------------------------------ */
/*  Main Login Page                                                    */
/* ------------------------------------------------------------------ */

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginState, setLoginState] = useState<LoginState>('idle');
  const [altLogin, setAltLogin] = useState<AltLogin>(null);
  const [qrCountdown, setQrCountdown] = useState(60);

  const handleLogin = useCallback(() => {
    if (!username.trim() || !password.trim()) {
      setLoginState('error');
      setTimeout(() => setLoginState('idle'), 400);
      return;
    }
    setLoginState('loading');
    setTimeout(() => {
      setLoginState('success');
    }, 2000);
  }, [username, password]);

  // QR countdown
  useEffect(() => {
    if (altLogin !== 'qr') return;
    setQrCountdown(60);
    const timer = setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) return 60;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [altLogin]);

  return (
    <div
      className="relative min-h-[100dvh] w-full flex items-center justify-start overflow-hidden"
      style={{ background: '#050B14' }}
    >
      <GlobeGlow />
      <AgentSwarmBackground />

      {/* Vignette overlay */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 2,
          background: 'radial-gradient(ellipse at 30% 50%, transparent 30%, rgba(5, 11, 20, 0.8) 70%)',
        }}
      />

      {/* ── Login Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2, ease: easeEnter }}
        className="relative z-10 w-full max-w-md mr-[10%] max-md:mr-0 max-md:px-6"
      >
        <div
          className="rounded-2xl p-10"
          style={{
            background: '#0A111D',
            border: '1px solid #1A2840',
            boxShadow: '0 24px 80px rgba(0, 0, 0, 0.5), 0 0 1px rgba(59, 130, 246, 0.1)',
          }}
        >
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4, ease: easeEnter }}
            className="flex items-center justify-center gap-3 mb-3"
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #3B82F6, #06B6D4)' }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <span
              className="font-display text-2xl font-bold"
              style={{ color: '#F8FAFC' }}
            >
              Hawk Eye
            </span>
          </motion.div>

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4, ease: easeEnter }}
            className="text-center mb-2"
          >
            <h2
              className="font-body text-lg font-semibold"
              style={{ color: '#F8FAFC' }}
            >
              منصة الذكاء الاصطناعي للتحليل الجنائي
            </h2>
            <p className="font-body text-sm mt-1" style={{ color: '#475569' }}>
              CDR Forensic Intelligence Platform
            </p>
          </motion.div>

          {/* Divider */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.3 }}
            className="my-6"
            style={{ height: 1, background: '#1A2840' }}
          />

          {/* Username Input */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.4, ease: easeEnter }}
            className="mb-4"
          >
            <label
              className="block font-body text-sm font-medium mb-2"
              style={{ color: '#94A3B8' }}
            >
              اسم المستخدم / البريد الإلكتروني
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setLoginState('idle'); }}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className="w-full h-11 px-4 rounded-lg font-body text-sm outline-none transition-all duration-200"
              style={{
                background: '#121C2B',
                border: `1px solid ${loginState === 'error' && !username ? '#EF4444' : '#1A2840'}`,
                color: '#F8FAFC',
              }}
              placeholder="أدخل اسم المستخدم"
              autoFocus
            />
          </motion.div>

          {/* Password Input */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.4, ease: easeEnter }}
            className="mb-4"
          >
            <label
              className="block font-body text-sm font-medium mb-2"
              style={{ color: '#94A3B8' }}
            >
              كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setLoginState('idle'); }}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full h-11 px-4 pl-12 rounded-lg font-body text-sm outline-none transition-all duration-200"
                style={{
                  background: '#121C2B',
                  border: `1px solid ${loginState === 'error' && !password ? '#EF4444' : '#1A2840'}`,
                  color: '#F8FAFC',
                }}
                placeholder="أدخل كلمة المرور"
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md transition-colors duration-200 hover:bg-[#1A2840]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" style={{ color: '#475569' }} />
                ) : (
                  <Eye className="w-4 h-4" style={{ color: '#475569' }} />
                )}
              </button>
            </div>
          </motion.div>

          {/* Error Message */}
          <AnimatePresence>
            {loginState === 'error' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="mb-4 px-3 py-2.5 rounded-lg font-body text-xs font-medium"
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: '#EF4444',
                }}
              >
                اسم المستخدم أو كلمة المرور غير صحيحة
              </motion.div>
            )}
          </AnimatePresence>

          {/* Remember Me */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.4, ease: easeEnter }}
            className="flex items-center gap-2 mb-5"
          >
            <button
              onClick={() => setRememberMe(!rememberMe)}
              className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0 transition-all duration-150"
              style={{
                background: rememberMe ? '#3B82F6' : 'transparent',
                border: rememberMe ? 'none' : '1px solid #475569',
              }}
            >
              {rememberMe && <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}><svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></motion.div>}
            </button>
            <span className="font-body text-xs" style={{ color: '#94A3B8' }}>
              تذكرني
            </span>
          </motion.div>

          {/* Login Button */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.4, ease: easeEnter }}
          >
            <motion.button
              onClick={handleLogin}
              disabled={loginState === 'loading'}
              animate={
                loginState === 'error'
                  ? { x: [0, -8, 8, -4, 0] }
                  : loginState === 'success'
                    ? { opacity: 0, scale: 0.98 }
                    : {}
              }
              transition={{ duration: 0.4 }}
              className="w-full h-11 rounded-lg font-body text-sm font-semibold transition-all duration-200 hover:brightness-110 disabled:opacity-80 disabled:cursor-wait flex items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(135deg, #3B82F6, #06B6D4)',
                color: '#F8FAFC',
              }}
            >
              {loginState === 'loading' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري تسجيل الدخول...
                </>
              ) : loginState === 'success' ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8L6.5 11.5L13 4.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  تم تسجيل الدخول
                </>
              ) : (
                'تسجيل الدخول'
              )}
            </motion.button>
          </motion.div>

          {/* Alternative Login Divider */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65, duration: 0.3 }}
            className="flex items-center gap-3 my-6"
          >
            <div className="flex-1" style={{ height: 1, background: '#1A2840' }} />
            <span className="font-body text-xs" style={{ color: '#475569' }}>
              أو
            </span>
            <div className="flex-1" style={{ height: 1, background: '#1A2840' }} />
          </motion.div>

          {/* Alternative Login Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.4, ease: easeEnter }}
            className="flex items-center gap-3"
          >
            <button
              onClick={() => setAltLogin('smartcard')}
              className="flex-1 h-10 flex items-center justify-center gap-2 rounded-lg font-body text-xs font-medium transition-all duration-200 hover:brightness-110"
              style={{
                background: '#121C2B',
                border: '1px solid #1A2840',
                color: '#94A3B8',
              }}
            >
              <Shield className="w-4 h-4" style={{ color: '#3B82F6' }} />
              Smart Card
            </button>
            <button
              onClick={() => setAltLogin('qr')}
              className="flex-1 h-10 flex items-center justify-center gap-2 rounded-lg font-body text-xs font-medium transition-all duration-200 hover:brightness-110"
              style={{
                background: '#121C2B',
                border: '1px solid #1A2840',
                color: '#94A3B8',
              }}
            >
              <QrCode className="w-4 h-4" style={{ color: '#06B6D4' }} />
              رمز QR
            </button>
          </motion.div>

          {/* Divider */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75, duration: 0.3 }}
            className="my-6"
            style={{ height: 1, background: '#1A2840' }}
          />

          {/* Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.3 }}
            className="text-center"
          >
            <p className="font-body text-xs" style={{ color: '#94A3B8' }}>
              هل نسيت كلمة المرور؟{' '}
              <button className="font-medium transition-colors duration-200 hover:brightness-125" style={{ color: '#3B82F6' }}>
                استعادة
              </button>
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* ── Smart Card Overlay ── */}
      <AnimatePresence>
        {altLogin === 'smartcard' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(5, 11, 20, 0.85)', backdropFilter: 'blur(8px)' }}
            onClick={() => setAltLogin(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-sm rounded-xl p-8 text-center"
              style={{
                background: '#0A111D',
                border: '1px solid #1A2840',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-body text-base font-semibold" style={{ color: '#F8FAFC' }}>
                  تسجيل الدخول بالبطاقة الذكية
                </h3>
                <button
                  onClick={() => setAltLogin(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-[#121C2B]"
                >
                  <X className="w-4 h-4" style={{ color: '#94A3B8' }} />
                </button>
              </div>
              <div
                className="w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                style={{
                  background: 'rgba(59, 130, 246, 0.1)',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                }}
              >
                <Shield className="w-10 h-10" style={{ color: '#3B82F6' }} />
              </div>
              <p className="font-body text-sm mb-6" style={{ color: '#94A3B8' }}>
                يرجى إدخال البطاقة الذكية في القارئ
              </p>
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#3B82F6' }} />
                <span className="font-mono text-xs" style={{ color: '#475569' }}>
                  في انتظار البطاقة...
                </span>
              </div>
              <button
                onClick={() => setAltLogin(null)}
                className="mt-6 h-9 px-6 rounded-lg font-body text-sm font-medium transition-all duration-200"
                style={{
                  background: '#121C2B',
                  border: '1px solid #1A2840',
                  color: '#94A3B8',
                }}
              >
                إلغاء
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── QR Code Overlay ── */}
      <AnimatePresence>
        {altLogin === 'qr' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(5, 11, 20, 0.85)', backdropFilter: 'blur(8px)' }}
            onClick={() => setAltLogin(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-sm rounded-xl p-8 text-center"
              style={{
                background: '#0A111D',
                border: '1px solid #1A2840',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-body text-base font-semibold" style={{ color: '#F8FAFC' }}>
                  مسح رمز QR
                </h3>
                <button
                  onClick={() => setAltLogin(null)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors duration-200 hover:bg-[#121C2B]"
                >
                  <X className="w-4 h-4" style={{ color: '#94A3B8' }} />
                </button>
              </div>

              {/* QR Code Placeholder */}
              <div
                className="w-48 h-48 rounded-xl mx-auto mb-4 flex items-center justify-center p-4"
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #1A2840',
                }}
              >
                <div className="w-full h-full relative">
                  {/* Stylized QR pattern */}
                  <svg viewBox="0 0 100 100" className="w-full h-full">
                    <rect x="5" y="5" width="25" height="25" rx="2" fill="#0A111D"/>
                    <rect x="10" y="10" width="15" height="15" rx="1" fill="#F8FAFC"/>
                    <rect x="13" y="13" width="9" height="9" rx="1" fill="#0A111D"/>
                    <rect x="70" y="5" width="25" height="25" rx="2" fill="#0A111D"/>
                    <rect x="75" y="10" width="15" height="15" rx="1" fill="#F8FAFC"/>
                    <rect x="78" y="13" width="9" height="9" rx="1" fill="#0A111D"/>
                    <rect x="5" y="70" width="25" height="25" rx="2" fill="#0A111D"/>
                    <rect x="10" y="75" width="15" height="15" rx="1" fill="#F8FAFC"/>
                    <rect x="13" y="78" width="9" height="9" rx="1" fill="#0A111D"/>
                    <rect x="40" y="5" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="55" y="15" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="40" y="25" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="5" y="40" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="20" y="45" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="35" y="40" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="50" y="50" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="60" y="40" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="70" y="55" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="85" y="45" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="40" y="60" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="50" y="70" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="60" y="80" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="70" y="70" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="85" y="75" width="8" height="8" rx="1" fill="#0A111D"/>
                    <rect x="45" y="45" width="5" height="5" rx="1" fill="#3B82F6"/>
                  </svg>
                </div>
              </div>

              <p className="font-body text-sm mb-4" style={{ color: '#94A3B8' }}>
                امسح رمز QR باستخدام تطبيق المصادقة
              </p>

              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-xs" style={{ color: '#475569' }}>
                  يتجدد خلال
                </span>
                <span
                  className="font-mono text-sm font-semibold"
                  style={{ color: '#06B6D4' }}
                >
                  {qrCountdown}ث
                </span>
              </div>

              <button
                onClick={() => setAltLogin(null)}
                className="mt-6 h-9 px-6 rounded-lg font-body text-sm font-medium transition-all duration-200"
                style={{
                  background: '#121C2B',
                  border: '1px solid #1A2840',
                  color: '#94A3B8',
                }}
              >
                إلغاء
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
