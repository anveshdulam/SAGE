import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Brain, Mic, MessageSquare, Layers, PlayCircle, Star, 
  PenTool, ArrowRight, BookOpen, Clock, Target, ShieldCheck, 
  Zap, Sparkles, Swords, CheckCircle2, ChevronRight, Volume2, Pause, Play
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { motion, AnimatePresence, useScroll, useTransform, useInView, useMotionValue, useSpring } from 'framer-motion';
import InteractiveAuroraBackground from '../components/Landing/InteractiveAuroraBackground';

// --- HERO ANIMATED CHAT ---
const HeroAnimatedChat = () => {
  const [messages] = useState([
    { role: 'user', text: "Explain the action potential of a neuron like I'm 5, based on lecture 4." }
  ]);
  const [isTyping, setIsTyping] = useState(true);
  const [botText, setBotText] = useState("");
  const [showCitation, setShowCitation] = useState(false);

  const fullBotText = "Imagine a neuron is like a tiny battery inside a salty soup. 🔋 When it wants to send a message, it suddenly opens little gates, letting the salt rush in. This causes a quick spark of electricity to shoot down its tail!";

  useEffect(() => {
    const typingTimeout = setTimeout(() => {
      setIsTyping(false);
      let i = 0;
      const interval = setInterval(() => {
        setBotText(fullBotText.slice(0, i + 1));
        i++;
        if (i === fullBotText.length) {
          clearInterval(interval);
          setTimeout(() => setShowCitation(true), 500);
        }
      }, 25);
      return () => clearInterval(interval);
    }, 1200);

    return () => clearTimeout(typingTimeout);
  }, []);

  return (
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6 bg-slate-900/90 rounded-b-2xl overflow-hidden relative">
      {/* Background Aura */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/20 blur-[100px] pointer-events-none rounded-full"></div>

      {/* User Message */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex justify-end z-10"
      >
        <div className="bg-surface/90 text-text-primary p-4 rounded-2xl rounded-tr-sm max-w-[85%] text-base md:text-lg border border-white/10 hairline-elevation backdrop-blur-md">
          {messages[0].text}
        </div>
      </motion.div>

      {/* SAGE Response */}
      <AnimatePresence>
        {(isTyping || botText.length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start gap-3 md:gap-4 z-10"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-cyan-500 flex items-center justify-center shrink-0 hairline-elevation border border-white/15 shadow-lg shadow-primary/20">
              <Brain size={20} className="text-white" />
            </div>
            <div className="bg-transparent text-text-primary p-2 md:p-4 max-w-[90%] relative font-sans">
              {isTyping ? (
                <div className="flex gap-2 items-center h-6">
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 rounded-full bg-text-muted"></motion.div>
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-2 h-2 rounded-full bg-text-muted"></motion.div>
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-2 h-2 rounded-full bg-text-muted"></motion.div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-base md:text-lg text-text-primary leading-relaxed m-0 font-medium">
                    {botText}
                  </p>
                  <AnimatePresence>
                    {showCitation && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8, x: -20 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        transition={{ type: "spring", stiffness: 400, damping: 25 }}
                        className="inline-flex self-start items-center gap-2 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/20 font-mono"
                      >
                        <ShieldCheck size={14} />
                        Source: Bio_101_Lecture_4.pdf (Page 12)
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- STICKY CURSOR-FOLLOWING INTERACTIVE BOX ---
const StickyInteractiveBox = ({ activeStep, setActiveStep }) => {
  const containerRef = useRef(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // High-performance smooth springs for cursor follow & 3D tilt
  const springX = useSpring(mouseX, { stiffness: 220, damping: 24 });
  const springY = useSpring(mouseY, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(springY, [-300, 300], [8, -8]);
  const rotateY = useTransform(springX, [-300, 300], [-8, 8]);
  const translateX = useTransform(springX, [-300, 300], [-10, 10]);
  const translateY = useTransform(springY, [-300, 300], [-10, 10]);

  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50 });
  const [isPlayingAudio, setIsPlayingAudio] = useState(true);
  const [selectedArenaOption, setSelectedArenaOption] = useState(null);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - (rect.left + rect.width / 2);
    const y = e.clientY - (rect.top + rect.height / 2);
    mouseX.set(x);
    mouseY.set(y);

    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const relY = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlightPos({ x: relX, y: relY });
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setSpotlightPos({ x: 50, y: 50 });
  };

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        x: translateX,
        y: translateY,
        transformStyle: 'preserve-3d',
      }}
      className="w-full h-full frosted-card rounded-3xl border border-white/15 p-6 md:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden transition-shadow hover:shadow-primary/20 cursor-default"
    >
      {/* Dynamic Cursor Spotlight Effect */}
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 opacity-60"
        style={{
          background: `radial-gradient(600px circle at ${spotlightPos.x}% ${spotlightPos.y}%, rgba(99, 102, 241, 0.18), transparent 80%)`
        }}
      />

      {/* Top Bar Indicators */}
      <div className="flex items-center justify-between border-b border-border/60 pb-4 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-rose-500/80"></span>
          <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
          <span className="w-3 h-3 rounded-full bg-emerald-500/80"></span>
          <span className="text-xs font-mono text-text-muted ml-2">SAGE Neural Engine v4.0</span>
        </div>

        {/* Feature Mode Switcher Pills */}
        <div className="flex gap-1 bg-surface/80 p-1 rounded-xl border border-border/80">
          {[0, 1, 2, 3].map((stepIdx) => (
            <button
              key={stepIdx}
              onClick={() => setActiveStep(stepIdx)}
              className={`w-6 h-6 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                activeStep === stepIdx
                  ? 'bg-primary text-white shadow-md'
                  : 'text-text-muted hover:text-text-primary hover:bg-surface'
              }`}
            >
              {stepIdx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Feature Content Box */}
      <div className="my-auto py-6 relative z-10">
        <AnimatePresence mode="wait">
          
          {/* STEP 0: RAG Chat Engine */}
          {activeStep === 0 && (
            <motion.div
              key="step-chat"
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -15 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-mono w-fit">
                <MessageSquare size={14} /> Strict Syllabus RAG Mode
              </div>
              
              <div className="p-4 rounded-2xl bg-surface/90 border border-border flex flex-col gap-3">
                <div className="text-xs font-mono text-text-muted">Query Prompt:</div>
                <div className="text-sm font-semibold text-text-primary">
                  "What is the time complexity of Dijkstra’s Algorithm with a Binary Heap?"
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 flex flex-col gap-2">
                <div className="text-xs font-mono text-primary font-bold flex items-center gap-1.5">
                  <Sparkles size={14} /> SAGE Neural Answer:
                </div>
                <p className="text-xs text-text-primary leading-relaxed">
                  The time complexity is <strong>O((V + E) log V)</strong> because each vertex is extracted in O(log V) and each edge relaxation takes O(log V).
                </p>
                <div className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 mt-1">
                  <CheckCircle2 size={13} /> Verified against CS_201_Graph_Algorithms.pdf (Page 44)
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 1: Auto Mind Maps */}
          {activeStep === 1 && (
            <motion.div
              key="step-mindmap"
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -15 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono">
                <Layers size={14} /> Knowledge Graph Synthesis
              </div>

              <div className="w-full relative py-6 flex flex-col items-center justify-center">
                {/* Central Root Node */}
                <div className="px-5 py-2.5 rounded-2xl bg-primary text-white font-bold text-xs shadow-lg shadow-primary/30 z-10 border border-primary/40">
                  ⚡ Neural Action Potential
                </div>

                {/* Connecting Graph Nodes */}
                <div className="grid grid-cols-3 gap-2 w-full mt-6 z-10">
                  <div className="p-2.5 rounded-xl bg-surface border border-border text-center text-[11px] font-medium text-text-primary shadow-sm hover:border-cyan-400 transition-colors">
                    1. Resting (-70mV)
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface border border-border text-center text-[11px] font-medium text-text-primary shadow-sm hover:border-cyan-400 transition-colors">
                    2. Na⁺ Inflow (+30mV)
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface border border-border text-center text-[11px] font-medium text-text-primary shadow-sm hover:border-cyan-400 transition-colors">
                    3. K⁺ Repolarization
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: AI Podcast Generator */}
          {activeStep === 2 && (
            <motion.div
              key="step-audio"
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -15 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono">
                  <Volume2 size={14} /> Dual-Host Audio Synthesis
                </div>
                <span className="text-xs font-mono text-text-muted">14:20 Duration</span>
              </div>

              <div className="p-5 rounded-2xl bg-surface/90 border border-border flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-text-primary">Ep. 4: Quantum Entanglement & Spin</h4>
                    <p className="text-xs text-text-muted">Featuring SAGE Synthesis & Scholar Maya</p>
                  </div>
                  <button
                    onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                    className="p-3 rounded-full bg-amber-500 text-slate-900 font-bold hover:scale-105 transition-transform cursor-pointer shadow-lg shadow-amber-500/30"
                  >
                    {isPlayingAudio ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                </div>

                {/* Animated Audio Equalizer Bars */}
                <div className="flex items-center justify-center gap-1.5 h-12 py-2">
                  {[40, 75, 55, 90, 30, 85, 60, 95, 45, 70, 35, 80, 65, 90, 50].map((h, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        height: isPlayingAudio ? [`${h * 0.4}%`, `${h}%`, `${h * 0.3}%`] : '20%'
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 0.8 + (i % 4) * 0.2,
                        ease: "easeInOut"
                      }}
                      className="w-1.5 rounded-full bg-gradient-to-t from-amber-500 to-amber-300"
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Scholar Battle Arena */}
          {activeStep === 3 && (
            <motion.div
              key="step-arena"
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -15 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono">
                  <Swords size={14} /> Live Scholar Combat
                </div>
                <div className="text-xs font-mono font-bold text-amber-400">⏱️ 08.4s</div>
              </div>

              <div className="p-4 rounded-2xl bg-surface/90 border border-border flex flex-col gap-2">
                <div className="text-xs font-mono text-text-muted">Target Question:</div>
                <div className="text-xs font-bold text-text-primary">
                  Which step of Cellular Respiration produces the highest yield of ATP?
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'a', text: 'Glycolysis' },
                  { id: 'b', text: 'Oxidative Phosphorylation', correct: true },
                  { id: 'c', text: 'Krebs Cycle' },
                  { id: 'd', text: 'Fermentation' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setSelectedArenaOption(opt.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      selectedArenaOption === opt.id
                        ? opt.correct
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'bg-rose-500/20 border-rose-500 text-rose-400'
                        : 'bg-surface/50 border-border hover:border-primary/50 text-text-primary'
                    }`}
                  >
                    {opt.text}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs font-mono text-text-muted border-t border-border/60 pt-4 relative z-10">
        <span>✨ Move cursor across card to tilt & explore</span>
        <span className="text-primary font-bold">Step {activeStep + 1} of 4</span>
      </div>
    </motion.div>
  );
};

// --- STICKY SCROLL SECTION ---
const StickyScrollSection = () => {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      id: 0,
      badge: 'INTERACT',
      badgeColor: 'text-primary bg-primary/10 border-primary/20',
      icon: MessageSquare,
      title: 'Your notes.\nYour answers.',
      desc: 'Stop relying on generic AI that hallucinates facts. SAGE uses strict Retrieval-Augmented Generation to restrict answers exclusively to your uploaded syllabus. Every answer includes a direct citation back to your source material.'
    },
    {
      id: 1,
      badge: 'VISUALIZE',
      badgeColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      icon: Layers,
      title: 'See the\nconnections.',
      desc: 'Instantly map out complex theories. SAGE automatically analyzes dense textbooks and draws conceptual connections, drastically improving cognitive retention for visual learners.'
    },
    {
      id: 2,
      badge: 'LISTEN',
      badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      icon: PlayCircle,
      title: 'Learn on\nthe go.',
      desc: 'Turn dry research papers into engaging, two-host audio discussions. Absorb your weekly readings while walking to class, commuting, or hitting the gym.'
    },
    {
      id: 3,
      badge: 'COMPETE',
      badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
      icon: Swords,
      title: 'Scholar Combat\nArena.',
      desc: 'Test your active recall under real-time pressure in 1v1 PvP duels or vs adaptive AI bots. Wager XP, unlock badges, and master challenging concepts through gamified competition.'
    }
  ];

  return (
    <section className="py-28 px-4 max-w-7xl mx-auto relative">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">

        {/* Left Column: Scrolling Feature Sections */}
        <div className="flex flex-col gap-[35vh] pb-[20vh] relative">
          {steps.map((step) => {
            const Icon = step.icon;
            const isActive = activeStep === step.id;
            return (
              <ScrollStep key={step.id} index={step.id} setActiveStep={setActiveStep} isActive={isActive}>
                <div 
                  onClick={() => setActiveStep(step.id)}
                  className="cursor-pointer group"
                >
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase mb-4 border transition-all ${step.badgeColor}`}>
                    <Icon size={16} /> {step.badge}
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black font-display text-text-primary mb-6 leading-tight whitespace-pre-line group-hover:text-primary transition-colors">
                    {step.title}
                  </h2>
                  <p className="text-lg md:text-xl text-text-muted font-sans leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </ScrollStep>
            );
          })}
        </div>

        {/* Right Column: Sticky Box that follows cursor & viewport smoothly */}
        <div className="hidden lg:block sticky top-28 self-start h-[560px] w-full">
          <StickyInteractiveBox activeStep={activeStep} setActiveStep={setActiveStep} />
        </div>

      </div>
    </section>
  );
};

const ScrollStep = ({ children, index, setActiveStep, isActive }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: "-25% 0px -35% 0px" });

  useEffect(() => {
    if (inView) {
      setActiveStep(index);
    }
  }, [inView, index, setActiveStep]);

  return (
    <motion.div
      ref={ref}
      animate={{ 
        opacity: isActive ? 1 : 0.3,
        scale: isActive ? 1 : 0.98,
        x: isActive ? 0 : -8
      }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col justify-center min-h-[40vh]"
    >
      {children}
    </motion.div>
  );
};

// --- INTERACTIVE 3D TILT CONTAINER ---
const Interactive3DTiltCard = ({ children }) => {
  const cardRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useSpring(useTransform(y, [-200, 200], [8, -8]), { stiffness: 300, damping: 25 });
  const rotateY = useSpring(useTransform(x, [-200, 200], [-8, 8]), { stiffness: 300, damping: 25 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(e.clientX - centerX);
    y.set(e.clientY - centerY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      className="w-full max-w-4xl relative z-10"
    >
      {children}
    </motion.div>
  );
};

// --- FEATURE CARDS (MAGNETIC & FROSTED) ---
const FeatureCard = ({ icon: Icon, title, description, color }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -6 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="frosted-card p-8 rounded-3xl flex flex-col gap-4 relative overflow-hidden group hover:border-primary/40 transition-colors"
    >
      <div className={`p-4 rounded-2xl w-fit ${color} bg-opacity-10 text-white mb-2 group-hover:scale-110 transition-transform duration-300`}>
        <Icon size={32} />
      </div>
      <h3 className="text-2xl font-bold font-display text-text-primary">{title}</h3>
      <p className="text-text-muted leading-relaxed font-sans text-base">{description}</p>
    </motion.div>
  );
};

// --- MAIN LANDING PAGE COMPONENT ---
export default function Landing() {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
  }, []);

  const handleStartStudying = () => {
    if (isSignedIn) {
      navigate('/dashboard');
    } else {
      navigate('/sign-up');
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text-primary overflow-x-hidden font-sans relative">
      {/* Interactive Aurora & Fluid Mesh Background (No particles) */}
      <InteractiveAuroraBackground />

      {/* Navbar */}
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-12 py-5 frosted-glass border-b border-border"
      >
        <div className="flex items-center gap-3">
          <div className="bg-primary/20 p-2 rounded-xl backdrop-blur-sm border border-primary/30">
            <img src="/logo.png" alt="SAGE Logo" className="w-5 h-5 object-contain" onError={(e) => { e.target.onerror = null; e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z'/%3E%3Cpath d='M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z'/%3E%3C/svg%3E" }} />
          </div>
          <span className="text-2xl font-bold font-display text-text-primary tracking-wide">SAGE</span>
        </div>
        <div className="flex items-center gap-6">
          {isSignedIn ? (
            <button onClick={() => navigate('/dashboard')} className="bg-white text-slate-900 px-6 py-2.5 rounded-full font-bold hover:bg-slate-200 transition-colors cursor-pointer shadow-lg">
              Dashboard
            </button>
          ) : (
            <>
              <Link to="/login" className="text-text-muted hover:text-text-primary font-medium transition-colors hidden sm:block">Log in</Link>
              <button onClick={() => navigate('/sign-up')} className="bg-white text-slate-900 px-6 py-2.5 rounded-full font-bold hover:bg-slate-200 transition-colors cursor-pointer shadow-lg">
                Sign Up
              </button>
            </>
          )}
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="pt-44 pb-20 px-4 flex flex-col items-center text-center max-w-6xl mx-auto relative z-10">
        
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full frosted-card border border-primary/30 text-primary text-sm font-semibold mb-8"
        >
          <Sparkles size={16} />
          <span>Next-Gen AI Study Companion & Battle Arena</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-5xl md:text-8xl font-display font-black tracking-tight text-text-primary mb-6 leading-[1.1]"
        >
          Master your coursework.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-400 to-cyan-400">Zero chaos.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-lg md:text-2xl font-sans text-text-muted mb-10 max-w-2xl leading-relaxed"
        >
          Turn dense textbooks and lecture notes into interactive study guides, live PvP battle arenas, mind maps, and audio podcasts.
        </motion.p>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleStartStudying}
          className="bg-primary hover:bg-primary-hover text-white text-xl font-bold px-10 py-5 rounded-full shadow-[0_0_50px_-10px_rgba(99,102,241,0.7)] flex items-center gap-3 mb-20 transition-all cursor-pointer"
        >
          Get Started for Free <ArrowRight size={24} />
        </motion.button>

        {/* 3D Tilt Hero Visual Mockup */}
        <Interactive3DTiltCard>
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="hidden md:flex absolute -top-6 -left-6 z-20 frosted-card px-4 py-2 rounded-2xl items-center gap-2 text-sm font-semibold text-emerald-400 border-emerald-500/30"
          >
            <ShieldCheck size={18} />
            <span>99.4% Factual Grounding</span>
          </motion.div>

          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="hidden md:flex absolute -bottom-6 -right-6 z-20 frosted-card px-4 py-2 rounded-2xl items-center gap-2 text-sm font-semibold text-primary border-primary/30"
          >
            <Zap size={18} />
            <span>Live 1v1 PvP Matchmaking</span>
          </motion.div>

          <div className="w-full aspect-[16/9] md:aspect-[21/9] frosted-card rounded-2xl border border-white/10 shadow-2xl flex flex-col z-10 hairline-elevation overflow-hidden">
            <div className="h-12 border-b border-border flex items-center px-4 gap-2 bg-surface/80">
              <div className="w-3 h-3 rounded-full bg-hp-low/80"></div>
              <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
              <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
            </div>

            <HeroAnimatedChat />
          </div>
        </Interactive3DTiltCard>
      </section>

      {/* Social Proof */}
      <section className="py-12 border-y border-white/5 bg-slate-900/30 backdrop-blur-sm relative z-20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-center gap-4 text-center">
          <Star className="text-emerald-400" fill="currentColor" />
          <h3 className="text-lg md:text-2xl font-medium text-slate-300">
            Join <span className="text-white font-bold">90% of scholars</span> who report higher exam grades with SAGE.
          </h3>
          <Star className="text-emerald-400" fill="currentColor" />
        </div>
      </section>

      {/* Sticky Scroll Feature Flow */}
      <StickyScrollSection />

      {/* Feature Grid */}
      <section className="py-28 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-extrabold font-display text-text-primary mb-6">Everything you need to master your syllabus</h2>
          <p className="text-lg md:text-xl text-text-muted font-sans max-w-2xl mx-auto">SAGE provides a comprehensive suite of active recall and retrieval tools.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureCard
            icon={Target}
            title="Spaced Repetition Drills"
            description="SAGE isolates your weakest knowledge spots and generates targeted SM-2 flashcard intervals for rapid retention."
            color="bg-red-500"
          />
          <FeatureCard
            icon={PenTool}
            title="OCR Handwritten Notes"
            description="Snap a photo of messy chalkboard or spiral notebook sketches and let SAGE transcribe and index them instantly."
            color="bg-amber-500"
          />
          <FeatureCard
            icon={BookOpen}
            title="Smart Executive Briefs"
            description="Ingest dense 100-page academic readings and get precise, citation-backed summaries tailored to your learning goals."
            color="bg-indigo-500"
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-28 pb-16 px-4 bg-bg border-t border-white/5 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-primary/10 blur-[150px] pointer-events-none rounded-full"></div>

        <div className="max-w-4xl mx-auto text-center relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-accent p-0.5 mb-8 shadow-xl shadow-primary/20 flex items-center justify-center">
            <div className="w-full h-full bg-surface rounded-2xl flex items-center justify-center text-primary">
              <Brain size={32} />
            </div>
          </div>
          <h2 className="text-4xl md:text-6xl font-bold font-display tracking-tight text-text-primary mb-6">Elevate your learning.</h2>
          <p className="text-lg md:text-xl text-text-muted font-sans mb-10 max-w-2xl">
            Join thousands of top-tier scholars studying smarter, not harder. Setup takes 30 seconds.
          </p>
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(99, 102, 241, 0.4)" }}
            whileTap={{ scale: 0.95 }}
            onClick={handleStartStudying}
            className="bg-primary hover:bg-primary-hover text-white text-lg md:text-xl font-extrabold px-10 py-4 rounded-full transition-all mb-20 cursor-pointer shadow-2xl flex items-center gap-3 border border-white/20"
          >
            <span>Start Your Free Trial</span>
            <ArrowRight size={22} />
          </motion.button>

          <div className="w-full border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-text-muted font-sans text-sm">
            <p>© 2026 SAGE Education. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-text-primary transition-colors">Privacy</a>
              <a href="#" className="hover:text-text-primary transition-colors">Terms</a>
              <a href="#" className="hover:text-text-primary transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
