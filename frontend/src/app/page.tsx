"use client";

import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import Link from 'next/link';
import { useState, useEffect, useRef, MouseEvent } from 'react';
import { FiChevronLeft, FiChevronRight, FiArrowRight, FiStar, FiShield, FiZap, FiAward, FiUsers, FiPlay } from 'react-icons/fi';

/* ─────────── FLOATING PARTICLE ─────────── */
function Particle({ delay, duration, x, y, size }: { delay: number; duration: number; x: number; y: number; size: number }) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, background: 'radial-gradient(circle, rgba(168,109,180,0.6) 0%, transparent 70%)' }}
      animate={{ y: [0, -40, 0], opacity: [0.2, 0.8, 0.2], scale: [1, 1.3, 1] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

/* ─────────── 3D TILT CARD ─────────── */
function Course3DCard({ course, index }: { course: CourseType; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [12, -12]), { stiffness: 200, damping: 30 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-12, 12]), { stiffness: 200, damping: 30 });
  const glowX = useTransform(x, [-0.5, 0.5], [0, 100]);
  const glowY = useTransform(y, [-0.5, 0.5], [0, 100]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const handleMouseLeave = () => { x.set(0); y.set(0); };

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.12, duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group cursor-pointer"
      style={{ perspective: 1000 }}
    >
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        whileHover={{ scale: 1.04 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative w-full rounded-[2rem] overflow-hidden shadow-2xl"
      >
        {/* Dynamic glow following cursor */}
        <motion.div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none z-30 rounded-[2rem]"
          style={{
            background: `radial-gradient(circle at ${glowX}% ${glowY}%, rgba(255,255,255,0.15) 0%, transparent 60%)`,
          }}
        />

        {/* Card image */}
        <div className="relative h-[200px] overflow-hidden">
          <img
            src={course.img}
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className={`absolute inset-0 bg-gradient-to-b ${course.overlay} opacity-70`} />
          {/* Duration badge */}
          <div className="absolute top-4 right-4 z-10">
            <span className="px-3 py-1.5 rounded-full text-xs font-black backdrop-blur-md bg-white/20 border border-white/30 text-white tracking-widest">
              {course.duration}
            </span>
          </div>
          {/* Category icon */}
          <div className="absolute bottom-4 left-4 z-10">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: course.accentBg }}>
              {course.icon}
            </div>
          </div>
        </div>

        {/* Card body */}
        <div className={`p-6 bg-gradient-to-br ${course.cardBg} border-t-0`} style={{ borderTop: `2px solid ${course.accentColor}30` }}>
          <p className="text-xs font-black tracking-[0.2em] uppercase mb-2" style={{ color: course.accentColor }}>
            {course.category}
          </p>
          <h3 className="text-lg font-black text-white leading-tight mb-3">{course.title}</h3>
          <p className="text-sm text-white/60 mb-5 leading-relaxed">{course.desc}</p>

          {/* Stars */}
          <div className="flex items-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <FiStar key={i} size={12} fill={i < 5 ? course.accentColor : 'transparent'} stroke={course.accentColor} />
            ))}
            <span className="text-xs text-white/50 ml-1">5.0</span>
          </div>

          {/* Enroll button */}
          <motion.button
            whileHover={{ scale: 1.05, x: 4 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2 text-sm font-black group/btn"
            style={{ color: course.accentColor }}
          >
            Enroll Now <FiArrowRight className="transition-transform group-hover/btn:translate-x-1" />
          </motion.button>
        </div>

        {/* 3D edge shine */}
        <div className="absolute inset-0 rounded-[2rem] pointer-events-none border border-white/10" />
        <div
          className="absolute inset-0 rounded-[2rem] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{ boxShadow: `0 0 40px ${course.accentColor}40, inset 0 0 40px ${course.accentColor}10` }}
        />
      </motion.div>
    </motion.div>
  );
}

/* ─────────── STATS COUNTER ─────────── */
function StatBadge({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -4, scale: 1.03 }}
      className="flex flex-col items-center gap-2 p-6 rounded-2xl border border-white/10 backdrop-blur-xl bg-white/5"
    >
      <div className="text-purple-400 mb-1">{icon}</div>
      <span className="text-3xl font-black text-white">{value}</span>
      <span className="text-xs text-white/50 font-bold uppercase tracking-widest text-center">{label}</span>
    </motion.div>
  );
}

/* ─────────── TYPES ─────────── */
type CourseType = {
  title: string;
  category: string;
  desc: string;
  duration: string;
  img: string;
  icon: string;
  accentColor: string;
  accentBg: string;
  overlay: string;
  cardBg: string;
};

/* ─────────── STATIC DATA ─────────── */
const slides = [
  {
    img: '/hero1.png',
    accent: '#f5c518',
    tag: "Kerala's #1 Job-Focused Academy",
    headline: 'Accelerate Your',
    highlight: 'Career',
    sub: 'Placement-focused courses in Healthcare, IT & Industrial Safety that match your career goals.',
    cta1: 'Start Learning',
    cta2: 'Explore Courses',
  },
  {
    img: '/hero2.png',
    accent: '#ff6b35',
    tag: '100% Placement Focused Training',
    headline: 'Earn Your',
    highlight: 'Certification',
    sub: 'Industry-recognized certifications in HSE Engineering, General Duty, and Hospital Administration.',
    cta1: 'Enroll Now',
    cta2: 'View Courses',
  },
  {
    img: '/hero3.png',
    accent: '#00e5d1',
    tag: 'Expert Instructors • Live + Recorded',
    headline: 'Learn From',
    highlight: 'The Best',
    sub: 'Expert-led online classes with lifetime access. Learn 24/7 with recorded sessions and live doubt clearing.',
    cta1: 'Register Free',
    cta2: 'View Courses',
  },
  {
    img: '/hero4.png',
    accent: '#c084fc',
    tag: 'IT • Healthcare • Industrial Safety',
    headline: 'Land Your',
    highlight: 'Dream Job',
    sub: 'From SOC Analyst to Ethical Hacker — our courses guarantee you are job-ready from day one.',
    cta1: 'Get Started',
    cta2: 'View Courses',
  },
];

const courses: CourseType[] = [
  {
    title: "Diploma in HSE Engineering",
    category: "Industrial Safety",
    desc: "Master health, safety & environmental standards for high-risk industrial environments with hands-on training.",
    duration: "6 MONTHS",
    img: "/assest/HSE COURSE COVER.png",
    icon: "⚙️",
    accentColor: "#f5c518",
    accentBg: "rgba(245,197,24,0.2)",
    overlay: "from-amber-900/80 to-amber-600/20",
    cardBg: "from-[#1a1408] to-[#0d0d0d]",
  },
  {
    title: "General Duty Assistant (GDA) General",
    category: "Healthcare",
    desc: "Comprehensive GDA training covering patient care, ward management and clinical support in hospitals.",
    duration: "6 MONTHS",
    img: "/assest/GDA GENERAL COURSE COVER.png",
    icon: "🏥",
    accentColor: "#ff6b35",
    accentBg: "rgba(255,107,53,0.2)",
    overlay: "from-orange-900/80 to-orange-600/20",
    cardBg: "from-[#180a04] to-[#0d0d0d]",
  },
  {
    title: "General Duty Assistant (GDA) NCVET",
    category: "NCVET Certified",
    desc: "Nationally recognized NCVET-certified GDA program, accepted across all major hospitals in India.",
    duration: "6 MONTHS",
    img: "/assest/GDA NCVET COURSE COVER.png",
    icon: "📋",
    accentColor: "#f472b6",
    accentBg: "rgba(244,114,182,0.2)",
    overlay: "from-rose-900/80 to-rose-600/20",
    cardBg: "from-[#180612] to-[#0d0d0d]",
  },
  {
    title: "Diploma in Hospital Administration",
    category: "Management",
    desc: "Lead healthcare facilities with expertise in hospital operations, patient flow & administrative excellence.",
    duration: "6 MONTHS ",
    img: "/assest/HOSPITAL ADMINISTRATION COURSE COVER.png",
    icon: "🏢",
    accentColor: "#38bdf8",
    accentBg: "rgba(56,189,248,0.2)",
    overlay: "from-sky-900/80 to-sky-600/20",
    cardBg: "from-[#040e18] to-[#0d0d0d]",
  },
  {
    title: "Certified Ethical Hacker (C|EH)",
    category: "Cyber Security",
    desc: "EC-Council aligned C|EH training — penetration testing, vulnerability assessment & offensive security.",
    duration: "6 MONTHS",
    img: "/assest/ETHICAL HACKING COURSE COVER.png",
    icon: "🛡️",
    accentColor: "#4ade80",
    accentBg: "rgba(74,222,128,0.2)",
    overlay: "from-green-900/80 to-green-600/20",
    cardBg: "from-[#060f08] to-[#0d0d0d]",
  },
  {
    title: "Certified SOC Analyst (C|SA)",
    category: "Security Operations",
    desc: "Become a job-ready SOC Analyst with real-world SIEM, threat detection & incident response skills.",
    duration: "6 MONTHS ",
    img: "/assest/SOC COURSE COVER.png",
    icon: "📡",
    accentColor: "#a78bfa",
    accentBg: "rgba(167,139,250,0.2)",
    overlay: "from-violet-900/80 to-violet-600/20",
    cardBg: "from-[#0c0818] to-[#0d0d0d]",
  },
];

const PARTICLES = [
  { id: 0, x: 12, y: 15, size: 45, delay: 0.5, duration: 5.2 },
  { id: 1, x: 85, y: 20, size: 30, delay: 1.2, duration: 4.8 },
  { id: 2, x: 40, y: 75, size: 60, delay: 2.0, duration: 6.5 },
  { id: 3, x: 65, y: 45, size: 70, delay: 0.1, duration: 7.2 },
  { id: 4, x: 25, y: 60, size: 25, delay: 3.4, duration: 4.0 },
  { id: 5, x: 78, y: 88, size: 50, delay: 1.8, duration: 5.9 },
  { id: 6, x: 50, y: 10, size: 35, delay: 0.8, duration: 4.5 },
  { id: 7, x: 92, y: 62, size: 65, delay: 2.5, duration: 6.8 },
  { id: 8, x: 8, y: 82, size: 40, delay: 1.5, duration: 5.0 },
  { id: 9, x: 33, y: 30, size: 55, delay: 3.1, duration: 7.5 },
  { id: 10, x: 70, y: 15, size: 28, delay: 0.3, duration: 4.2 },
  { id: 11, x: 18, y: 90, size: 75, delay: 2.8, duration: 8.0 },
  { id: 12, x: 95, y: 35, size: 48, delay: 1.0, duration: 5.5 },
  { id: 13, x: 58, y: 70, size: 32, delay: 0.7, duration: 4.7 },
  { id: 14, x: 45, y: 50, size: 62, delay: 2.2, duration: 6.3 },
  { id: 15, x: 82, y: 55, size: 22, delay: 3.9, duration: 4.1 },
  { id: 16, x: 30, y: 5, size: 58, delay: 1.4, duration: 5.8 },
  { id: 17, x: 62, y: 80, size: 38, delay: 0.9, duration: 5.1 },
];

/* ─────────── MAIN COMPONENT ─────────── */
export default function Home() {
  const particles = PARTICLES;

  const [current, setCurrent] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [consultationName, setConsultationName] = useState("");
  const [consultationPhone, setConsultationPhone] = useState("");

  const handleWhatsAppRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultationName.trim()) {
      alert("Please enter your full name.");
      return;
    }
    if (!consultationPhone.trim()) {
      alert("Please enter your phone number.");
      return;
    }
    const message = `Hello Tech Meridian Academy, I would like to request a free consultation.\n\nName: ${consultationName.trim()}\nPhone: ${consultationPhone.trim()}`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/916282730508?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const goTo = (idx: number) => { setCurrent(idx); };
  const prev = () => goTo((current - 1 + slides.length) % slides.length);
  const next = () => goTo((current + 1) % slides.length);

  const slide = slides[current];

  return (
    <main className="min-h-screen font-sans" style={{ background: 'linear-gradient(135deg, #07071a 0%, #0d0d1f 50%, #070714 100%)' }}>

      {/* ══════════════════════════ HERO ══════════════════════════ */}
      <section className="relative w-full overflow-hidden" style={{ minHeight: '100svh' }}>

        {/* Animated mesh background */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0" style={{
            background: 'radial-gradient(ellipse 80% 60% at 50% -20%, rgba(120,60,200,0.35) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 80% 80%, rgba(0,180,166,0.15) 0%, transparent 70%)'
          }} />
          {particles.map(p => <Particle key={p.id} {...p} />)}
          {/* Grid lines */}
          <div className="absolute inset-0 opacity-[0.04]" style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '80px 80px'
          }} />
        </div>

        {/* Slide bg image with crossfade */}
        <AnimatePresence initial={false}>
          <motion.div
            key={current}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.18 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
            className="absolute inset-0 z-0"
          >
            <img src={slide.img} alt="" className="w-full h-full object-cover object-center" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-r from-[#07071a]/95 via-[#07071a]/70 to-transparent z-0" />

        {/* Content */}
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col justify-center" style={{ minHeight: '100svh' }}>
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12 pt-20 pb-16 lg:pt-24 lg:pb-20">

            {/* Left: Text */}
            <div className="w-full lg:w-[55%] flex flex-col items-start">


              {/* Accent badge */}
              <AnimatePresence mode="wait">
                <motion.div key={current + '-badge'}
                  initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2 mb-6 text-xs font-black text-white backdrop-blur-xl border border-white/10"
                  style={{ background: `${slide.accent}22` }}
                >
                  <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: slide.accent }} />
                  {slide.tag}
                </motion.div>
              </AnimatePresence>

              {/* Headline */}
              <AnimatePresence mode="wait">
                <motion.h1 key={current + '-h1'}
                  initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.5 }}
                  className="text-4xl xs:text-5xl sm:text-6xl md:text-7xl font-black text-white leading-[1.05] mb-4"
                >
                  {slide.headline}{' '}
                  <span className="relative inline-block">
                    <span
                      className="relative z-10 px-4 py-1 rounded-2xl"
                      style={{ color: slide.accent, textShadow: `0 0 40px ${slide.accent}80` }}
                    >
                      {slide.highlight}
                    </span>
                    <span
                      className="absolute inset-0 rounded-2xl blur-xl opacity-30 z-0"
                      style={{ background: slide.accent }}
                    />
                  </span>
                </motion.h1>
              </AnimatePresence>

              {/* Sub */}
              <AnimatePresence mode="wait">
                <motion.p key={current + '-p'}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="text-base md:text-xl leading-relaxed mb-8 lg:mb-10 font-medium max-w-xl"
                  style={{ color: 'rgba(255,255,255,0.65)' }}
                >
                  {slide.sub}
                </motion.p>
              </AnimatePresence>

              {/* CTAs */}
              <AnimatePresence mode="wait">
                <motion.div key={current + '-cta'}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-4"
                >
                  <Link href="/register">
                    <motion.span
                      whileHover={{ scale: 1.06, boxShadow: `0 20px 40px ${slide.accent}50` }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 font-black text-base px-8 py-4 rounded-2xl shadow-xl text-[#0d0d1f] cursor-pointer"
                      style={{ background: `linear-gradient(135deg, ${slide.accent}, ${slide.accent}cc)` }}
                    >
                      {slide.cta1} <FiArrowRight />
                    </motion.span>
                  </Link>
                  <Link href="#courses">
                    <motion.span
                      whileHover={{ scale: 1.04, background: 'rgba(255,255,255,0.1)' }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center gap-2 font-bold text-base px-8 py-4 rounded-2xl border border-white/20 text-white backdrop-blur-sm cursor-pointer transition-colors"
                    >
                      {slide.cta2}
                    </motion.span>
                  </Link>
                </motion.div>
              </AnimatePresence>

              {/* Dot indicators */}
              <div className="flex items-center gap-3 mt-12">
                {slides.map((_, i) => (
                  <button key={i} onClick={() => goTo(i)}
                    className="transition-all duration-400 rounded-full"
                    style={{
                      width: i === current ? 36 : 10, height: 10,
                      backgroundColor: i === current ? slide.accent : 'rgba(255,255,255,0.25)',
                      boxShadow: i === current ? `0 0 14px ${slide.accent}` : 'none',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Right: Floating visual card */}
            <div className="w-full lg:w-[42%] flex items-center justify-center mt-4 lg:mt-0">
              <motion.div
                animate={{ y: [0, -14, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-full max-w-[400px]"
              >
                {/* Main image */}
                <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={current + '-heroimg'}
                      initial={{ opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1 }}
                      src={slide.img}
                      alt="hero"
                      className="w-full aspect-[4/3] object-cover"
                    />
                  </AnimatePresence>
                  <div className="absolute inset-0" style={{
                    background: `linear-gradient(135deg, ${slide.accent}20 0%, transparent 60%)`
                  }} />

                  {/* Play button overlay */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setVideoPlaying(!videoPlaying)}
                      className="w-16 h-16 rounded-full flex items-center justify-center backdrop-blur-md border border-white/30 bg-white/20 text-white shadow-xl"
                    >
                      <FiPlay size={22} fill="white" />
                    </motion.button>
                  </div>
                </div>

                {/* Floating stat badges */}
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-6 -left-6 px-4 py-3 rounded-2xl backdrop-blur-xl bg-white/10 border border-white/20 flex items-center gap-3 shadow-xl"
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-400/20 flex items-center justify-center"><FiAward size={18} className="text-amber-400" /></div>
                  <div><p className="text-white font-black text-sm leading-tight">Top Rated</p><p className="text-white/50 text-[10px] font-bold uppercase tracking-wider">Institution</p></div>
                </motion.div>

                <motion.div
                  animate={{ y: [0, 10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                  className="absolute -bottom-6 -right-6 px-4 py-3 rounded-2xl backdrop-blur-xl bg-white/10 border border-white/20 flex items-center gap-3 shadow-xl"
                >
                  <div className="w-9 h-9 rounded-xl bg-green-400/20 flex items-center justify-center"><FiUsers size={18} className="text-green-400" /></div>
                  <div><p className="text-white font-black text-sm leading-tight">5000+</p><p className="text-white/50 text-[10px] font-bold uppercase tracking-wider">Graduates</p></div>
                </motion.div>

                {/* Glowing ring */}
                <div className="absolute -inset-4 rounded-[3rem] -z-10 blur-2xl opacity-25" style={{ background: slide.accent }} />
              </motion.div>
            </div>
          </div>
        </div>

        {/* Nav arrows */}
        <button onClick={prev} className="absolute left-2 md:left-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all">
          <FiChevronLeft size={18} />
        </button>
        <button onClick={next} className="absolute right-2 md:right-8 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all">
          <FiChevronRight size={18} />
        </button>
      </section>

      {/* ══════════════════════════ STATS STRIP ══════════════════════════ */}
      <section className="w-full py-10 md:py-16 px-4 sm:px-6">
        <div className="max-w-[1100px] mx-auto">
          <div className="relative rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-12 overflow-hidden border border-white/10"
            style={{ background: 'linear-gradient(135deg, rgba(168,109,180,0.15) 0%, rgba(56,189,248,0.1) 50%, rgba(74,222,128,0.1) 100%)' }}>
            <div className="absolute inset-0 backdrop-blur-xl rounded-[2rem] md:rounded-[2.5rem]" />
            <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              <StatBadge value="5000+" label="Students Placed" icon={<FiUsers size={22} />} />
              <StatBadge value="6+" label="Expert Courses" icon={<FiAward size={22} />} />
              <StatBadge value="100%" label="Placement Focus" icon={<FiZap size={22} />} />
              <StatBadge value="24/7" label="Learning Access" icon={<FiShield size={22} />} />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════ PROMO BANNER ══════════════════════════ */}
      <section className="w-full px-4 sm:px-6 py-4 md:py-8">
        <div className="max-w-[1200px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
            whileHover={{ scale: 1.01 }}
            className="relative rounded-[2rem] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)] cursor-pointer group"
            style={{ boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 20px 60px rgba(0,0,0,0.5), 0 0 80px rgba(56,189,248,0.08)' }}
          >
            <img
              src="/promo-banner.png.jpeg"
              alt="Shape Your Future with Tech Meridian Academy"
              className="w-full h-auto object-cover block transition-transform duration-700 group-hover:scale-[1.02]"
            />
            {/* Subtle overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2rem]" />
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════ 3D COURSES ══════════════════════════ */}
      <section id="courses" className="w-full py-14 md:py-20 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">

          {/* Section header */}
          <div className="text-center mb-10 md:mb-16">
            <motion.p
              initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
              className="text-xs font-black tracking-[0.35em] uppercase text-purple-400 mb-4"
            >
              TMA Courses
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="text-3xl sm:text-4xl md:text-6xl font-black text-white leading-tight"
            >
              Choose Your{' '}
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #c084fc, #38bdf8)' }}>
                Path
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-base md:text-lg text-white/50 mt-4 max-w-xl mx-auto px-4"
            >
              Industry-leading programs designed to fast-track your career in today&apos;s most in-demand fields.
            </motion.p>
          </div>

          {/* 3D Card Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {courses.map((course, i) => (
              <Course3DCard key={i} course={course} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════ FEATURES ══════════════════════════ */}
      <section id="features" className="w-full py-14 md:py-24 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center mb-12 md:mb-20">
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-xs font-black tracking-[0.35em] uppercase text-cyan-400 mb-4">Why Us</motion.p>
            <motion.h2 initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-3xl sm:text-4xl md:text-6xl font-black text-white">
              Why Choose{' '}
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #00e5d1, #a78bfa)' }}>
                Tech Meridian?
              </span>
            </motion.h2>
          </div>

          <div className="flex flex-col gap-24">
            {/* Feature 1 */}
            <div className="flex flex-col md:flex-row items-center gap-12 md:gap-16">
              <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="w-full md:w-1/2 relative">
                <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.5)]">
                  <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=80" alt="Mentor" className="w-full aspect-[4/3] object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/60 to-transparent" />
                </div>
                <motion.div animate={{ y: [0, -12, 0] }} transition={{ repeat: Infinity, duration: 4 }}
                  className="absolute -bottom-6 -right-6 p-4 rounded-2xl backdrop-blur-xl bg-white/10 border border-white/20 flex items-center gap-4 shadow-xl">
                  <div className="w-11 h-11 bg-purple-400/20 rounded-xl flex items-center justify-center text-xl">👨‍🏫</div>
                  <div><p className="font-black text-white text-sm">1-on-1</p><p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Mentorship</p></div>
                </motion.div>
                <div className="absolute -inset-2 rounded-[3rem] -z-10 blur-3xl opacity-20 bg-purple-500" />
              </motion.div>
              <motion.div initial={{ opacity: 0, x: 50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.15 }} className="w-full md:w-1/2">
                <p className="text-xs font-black tracking-[0.3em] uppercase text-purple-400 mb-4">Expert Guidance</p>
                <h3 className="text-3xl md:text-4xl font-black text-white mb-6">Expert Mentor Support</h3>
                <p className="text-white/55 text-lg leading-relaxed mb-8">Our industry-expert mentors provide dedicated guidance, answer complex questions, and ensure you&apos;re never stuck on a concept.</p>
                <ul className="space-y-4">
                  {["Responsive Live Q&A Sessions", "One-on-One Career Counseling", "Personalized Feedback"].map(item => (
                    <li key={item} className="flex items-center gap-3 text-white/80 font-semibold">
                      <span className="w-6 h-6 rounded-full bg-purple-500/30 flex items-center justify-center text-purple-400 text-xs">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>

            {/* Feature 2 */}
            <div className="flex flex-col md:flex-row-reverse items-center gap-12 md:gap-16">
              <motion.div initial={{ opacity: 0, x: 50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="w-full md:w-1/2 relative">
                <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.5)]">
                  <img src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80" alt="Recorded" className="w-full aspect-[4/3] object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-tl from-cyan-900/60 to-transparent" />
                </div>
                <motion.div animate={{ y: [0, 12, 0] }} transition={{ repeat: Infinity, duration: 5 }}
                  className="absolute -top-6 -left-6 p-4 rounded-2xl backdrop-blur-xl bg-white/10 border border-white/20 flex items-center gap-4 shadow-xl">
                  <div className="w-11 h-11 bg-cyan-400/20 rounded-xl flex items-center justify-center text-xl">📹</div>
                  <div><p className="font-black text-white text-sm">24/7 Access</p><p className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Recorded Video</p></div>
                </motion.div>
                <div className="absolute -inset-2 rounded-[3rem] -z-10 blur-3xl opacity-20 bg-cyan-500" />
              </motion.div>
              <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.15 }} className="w-full md:w-1/2">
                <p className="text-xs font-black tracking-[0.3em] uppercase text-cyan-400 mb-4">Always Available</p>
                <h3 className="text-3xl md:text-4xl font-black text-white mb-6">Online Recorded Classes</h3>
                <p className="text-white/55 text-lg leading-relaxed mb-8">All masterclasses are securely recorded and available in our portal, allowing you to re-watch complex topics whenever you need.</p>
                <ul className="space-y-4">
                  {["Anti-Piracy DRM Videos", "High-Quality 4K Streaming", "Lifetime Valid Access"].map(item => (
                    <li key={item} className="flex items-center gap-3 text-white/80 font-semibold">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/30 flex items-center justify-center text-cyan-400 text-xs">✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════ CTA BANNER ══════════════════════════ */}
      <section className="w-full px-4 sm:px-6 py-10 md:py-16">
        <div className="max-w-[1100px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="relative overflow-hidden rounded-[2rem] md:rounded-[3rem] p-8 sm:p-10 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-10"
            style={{ background: 'linear-gradient(135deg, #6d28d9 0%, #7c3aed 40%, #4f46e5 100%)' }}
          >
            {/* BG decoration */}
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-20 blur-3xl" style={{ background: '#c084fc', transform: 'translate(40%, -40%)' }} />
            <div className="absolute bottom-0 left-0 w-60 h-60 rounded-full opacity-20 blur-3xl" style={{ background: '#38bdf8', transform: 'translate(-30%, 40%)' }} />

            <div className="relative z-10 text-white max-w-lg w-full">
              <p className="text-xs font-black tracking-[0.3em] uppercase text-purple-200 mb-3">Free Consultation</p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 leading-tight">
                Confused About<br />Which Course?
              </h2>
              <p className="text-purple-200 font-medium leading-relaxed">
                Leave a request for a free consultation — we&apos;ll help you decide where to start and answer all your questions.
              </p>
              <p className="text-white/50 text-sm mt-3 italic">⏱ Expected wait time: 15 minutes</p>
            </div>

            <form className="relative z-10 w-full md:w-[380px] flex flex-col gap-4" onSubmit={handleWhatsAppRedirect}>
              <input
                type="text"
                placeholder="Your Full Name"
                value={consultationName}
                onChange={e => setConsultationName(e.target.value)}
                className="w-full bg-white/15 backdrop-blur-sm rounded-2xl px-6 py-4 outline-none text-white font-semibold placeholder:text-white/40 border border-white/20 focus:border-white/50 focus:bg-white/20 transition-all"
              />
              <input
                type="tel"
                placeholder="Phone Number"
                value={consultationPhone}
                onChange={e => setConsultationPhone(e.target.value)}
                className="w-full bg-white/15 backdrop-blur-sm rounded-2xl px-6 py-4 outline-none text-white font-semibold placeholder:text-white/40 border border-white/20 focus:border-white/50 focus:bg-white/20 transition-all"
              />
              <motion.button
                type="submit"
                whileHover={{ scale: 1.03, boxShadow: '0 10px 30px rgba(250,204,21,0.5)' }}
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-2xl py-4 font-black text-base text-[#3b1f80] shadow-xl cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #facc15, #fbbf24)' }}
              >
                LEAVE A REQUEST →
              </motion.button>
              <p className="text-[10px] text-white/40 text-center px-4">By clicking the button, you will be redirected to WhatsApp to submit your request.</p>
            </form>
          </motion.div>
        </div>
      </section>

      {/* ══════════════════════════ FOOTER ══════════════════════════ */}
      <footer className="w-full py-14 flex flex-col items-center gap-7 border-t border-white/8 px-4">

        {/* Logo with glow blend */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          whileHover={{ scale: 1.03 }}
          className="rounded-2xl overflow-hidden cursor-pointer"
          style={{
            background: 'white',
            boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 8px 40px rgba(0,0,0,0.5), 0 0 50px rgba(168,109,180,0.28), 0 0 100px rgba(56,189,248,0.1)',
          }}
        >
          <img
            src="/logo.png"
            alt="Tech Meridian Academy"
            className="w-52 sm:w-64 h-auto object-contain block"
          />
        </motion.div>

        {/* Divider */}
        <div className="w-24 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

        <motion.div
          animate={{ rotateX: [5, -5, 5], rotateY: [-10, 10, -10], y: [-4, 4, -4] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="px-8 py-3 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-white/40 text-xs font-black tracking-widest uppercase"
          style={{ transformStyle: 'preserve-3d', textShadow: '0 2px 0 rgba(0,0,0,0.8)' }}
        >
          Developed by SKYCLOUD TECHNOLOGIES
        </motion.div>
        <p className="text-white/25 text-xs">© 2025 Tech Meridian Academy. All rights reserved.</p>
      </footer>

      {/* Global styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; background: #0d0d1f; }
        ::-webkit-scrollbar-thumb { background: rgba(168,109,180,0.4); border-radius: 999px; }
        ::selection { background: rgba(168,109,180,0.4); color: white; }
        @media (max-width: 640px) {
          .hero-visual { display: none; }
        }
      `}} />
    </main>
  );
}
