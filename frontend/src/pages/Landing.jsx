import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Brain, MessageSquare, Layers, PlayCircle, Star, 
  PenTool, ArrowRight, BookOpen, Target, ShieldCheck, 
  Zap, Sparkles, Swords, CheckCircle2, Volume2, Pause, Play
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { motion, AnimatePresence, useScroll, useTransform, useInView, useMotionValue, useSpring } from 'framer-motion';

// --- ANIMATION VARIANTS (Premium & Smooth) ---
const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.1 }
  }
};

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 100, damping: 20 } }
};

const fadeUpSlow = {
  hidden: { opacity: 0, y: 60 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 80, damping: 25, duration: 1.2 } }
};

// --- HERO ANIMATED CHAT ---
const HeroAnimatedChat = () => {
  const [isTyping, setIsTyping] = useState(true);
  const [botText, setBotText] = useState("");
  const [showCitation, setShowCitation] = useState(false);
  const fullBotText = "Imagine a neuron is like a tiny battery inside a salty soup. 🔋 When it wants to send a message, it suddenly opens little gates, letting the salt rush in. This causes a quick spark!";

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
    <div className="flex-1 p-6 md:p-8 flex flex-col gap-6 bg-[#0a0a0a] rounded-b-2xl overflow-hidden relative border-t border-white/5">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/10 blur-[120px] pointer-events-none rounded-full"></div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="flex justify-end z-10">
        <div className="bg-[#1a1a1a] text-white/90 p-4 rounded-2xl rounded-tr-sm max-w-[85%] text-base shadow-xl border border-white/5">
          Explain the action potential of a neuron like I'm 5, based on lecture 4.
        </div>
      </motion.div>

      <AnimatePresence>
        {(isTyping || botText.length > 0) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }} className="flex justify-start gap-3 md:gap-4 z-10">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
              <Brain size={20} className="text-white" />
            </div>
            <div className="bg-transparent text-white/90 p-2 md:p-4 max-w-[90%] relative font-sans">
              {isTyping ? (
                <div className="flex gap-2 items-center h-6">
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 rounded-full bg-white/30"></motion.div>
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-2 h-2 rounded-full bg-white/30"></motion.div>
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-2 h-2 rounded-full bg-white/30"></motion.div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <p className="text-base text-white/90 leading-relaxed m-0 font-light">{botText}</p>
                  <AnimatePresence>
                    {showCitation && (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="inline-flex self-start items-center gap-2 bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-full text-xs font-mono border border-emerald-500/20">
                        <ShieldCheck size={14} /> Source: Bio_101_Lecture_4.pdf (Page 12)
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

  const springX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(springY, [-300, 300], [5, -5]);
  const rotateY = useTransform(springX, [-300, 300], [-5, 5]);

  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50 });
  const [isPlayingAudio, setIsPlayingAudio] = useState(true);

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - (rect.left + rect.width / 2));
    mouseY.set(e.clientY - (rect.top + rect.height / 2));
    setSpotlightPos({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  };

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => { mouseX.set(0); mouseY.set(0); setSpotlightPos({ x: 50, y: 50 }); }}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      className="w-full h-full bg-[#0a0a0a]/80 backdrop-blur-3xl rounded-[2.5rem] border border-white/5 p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden transition-shadow hover:shadow-primary/10"
    >
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-700 opacity-40"
        style={{ background: `radial-gradient(800px circle at ${spotlightPos.x}% ${spotlightPos.y}%, rgba(255,255,255,0.03), transparent 60%)` }}
      />

      <div className="flex items-center justify-between border-b border-white/5 pb-6 relative z-10">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span className="text-xs font-mono text-white/40 ml-4 tracking-widest uppercase">Engine 4.0</span>
        </div>
        <div className="flex gap-1.5 bg-white/5 p-1 rounded-xl border border-white/5">
          {[0, 1, 2, 3].map((stepIdx) => (
            <button
              key={stepIdx}
              onClick={() => setActiveStep(stepIdx)}
              className={`w-7 h-7 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                activeStep === stepIdx ? 'bg-white text-black shadow-lg' : 'text-white/40 hover:text-white hover:bg-white/10'
              }`}
            >
              {stepIdx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="my-auto py-8 relative z-10 h-full flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {activeStep === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="flex flex-col gap-6">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono w-fit">
                <MessageSquare size={14} /> Contextual Engine
              </div>
              <div className="p-5 rounded-2xl bg-[#111] border border-white/5 flex flex-col gap-3 shadow-inner">
                <div className="text-xs font-mono text-white/40 uppercase tracking-wider">Query</div>
                <div className="text-sm text-white/90 font-light">"What is the time complexity of Dijkstra’s Algorithm?"</div>
              </div>
              <div className="p-5 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 flex flex-col gap-4">
                <div className="text-xs font-mono text-primary flex items-center gap-2 tracking-wider uppercase">
                  <Sparkles size={14} /> Answer
                </div>
                <p className="text-sm text-white/80 leading-relaxed font-light">O((V + E) log V) with a Binary Heap.</p>
              </div>
            </motion.div>
          )}

          {activeStep === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="flex flex-col items-center gap-8">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-mono">
                <Layers size={14} /> Knowledge Graph
              </div>
              <div className="w-full relative flex flex-col items-center justify-center">
                <div className="px-6 py-3 rounded-full bg-white text-black font-medium text-sm shadow-2xl z-10">Neural Action Potential</div>
                <div className="grid grid-cols-3 gap-3 w-full mt-8 z-10">
                  <div className="p-3 rounded-2xl bg-[#111] border border-white/5 text-center text-xs text-white/70">1. Resting</div>
                  <div className="p-3 rounded-2xl bg-[#111] border border-white/5 text-center text-xs text-white/70">2. Na⁺ Inflow</div>
                  <div className="p-3 rounded-2xl bg-[#111] border border-white/5 text-center text-xs text-white/70">3. K⁺ Repolarization</div>
                </div>
              </div>
            </motion.div>
          )}

          {activeStep === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="flex flex-col gap-6">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono w-fit">
                <Volume2 size={14} /> Audio Synthesis
              </div>
              <div className="p-6 rounded-3xl bg-[#111] border border-white/5 flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-white/90">Ep. 4: Quantum Spin</h4>
                    <p className="text-xs text-white/40 mt-1">SAGE & Scholar Maya</p>
                  </div>
                  <button onClick={() => setIsPlayingAudio(!isPlayingAudio)} className="p-4 rounded-full bg-white text-black hover:scale-105 transition-transform">
                    {isPlayingAudio ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                </div>
                <div className="flex items-center justify-center gap-1.5 h-16">
                  {[40, 75, 55, 90, 30, 85, 60, 95, 45, 70].map((h, i) => (
                    <motion.div key={i} animate={{ height: isPlayingAudio ? [`${h * 0.4}%`, `${h}%`, `${h * 0.3}%`] : '20%' }} transition={{ repeat: Infinity, duration: 0.8 + (i % 4) * 0.2, ease: "easeInOut" }} className="w-2 rounded-full bg-white/20" />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeStep === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }} className="flex flex-col gap-5">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono w-fit">
                <Swords size={14} /> Scholar Combat
              </div>
              <div className="p-5 rounded-2xl bg-[#111] border border-white/5 flex flex-col gap-2">
                <div className="text-xs font-mono text-white/40 uppercase">Target</div>
                <div className="text-sm font-light text-white/90">Which step produces the highest yield of ATP?</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {['Glycolysis', 'Oxidative Phosphorylation', 'Krebs Cycle', 'Fermentation'].map((opt, i) => (
                  <div key={i} className={`p-3.5 rounded-xl border border-white/5 text-center text-xs text-white/60 bg-white/5 ${i===1 ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10' : ''}`}>
                    {opt}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

// --- STICKY SCROLL SECTION ---
const ScrollStep = ({ children, index, setActiveStep, isActive }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: "-40% 0px -40% 0px" });

  useEffect(() => {
    if (inView) setActiveStep(index);
  }, [inView, index, setActiveStep]);

  return (
    <motion.div ref={ref} animate={{ opacity: isActive ? 1 : 0.15, y: isActive ? 0 : 20 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col justify-center min-h-[40vh]">
      {children}
    </motion.div>
  );
};

const StickyScrollSection = () => {
  const [activeStep, setActiveStep] = useState(0);
  const steps = [
    { id: 0, title: 'Your notes.\nYour answers.', desc: 'Stop relying on generic AI that hallucinates facts. SAGE uses strict Retrieval-Augmented Generation to restrict answers exclusively to your uploaded syllabus.' },
    { id: 1, title: 'See the\nconnections.', desc: 'Instantly map out complex theories. SAGE automatically analyzes dense textbooks and draws conceptual connections, drastically improving cognitive retention.' },
    { id: 2, title: 'Learn on\nthe go.', desc: 'Turn dry research papers into engaging, two-host audio discussions. Absorb your weekly readings while walking to class or commuting.' },
    { id: 3, title: 'Scholar Combat\nArena.', desc: 'Test your active recall under real-time pressure in 1v1 PvP duels. Wager XP, unlock badges, and master challenging concepts through gamified competition.' }
  ];

  return (
    <section className="py-24 px-6 max-w-7xl mx-auto relative border-t border-white/5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-start">
        <div className="flex flex-col gap-32 pb-32">
          {steps.map((step) => (
            <ScrollStep key={step.id} index={step.id} setActiveStep={setActiveStep} isActive={activeStep === step.id}>
              <div onClick={() => setActiveStep(step.id)} className="cursor-pointer">
                <h2 className="text-4xl md:text-5xl font-light text-white mb-6 leading-tight whitespace-pre-line tracking-tight">{step.title}</h2>
                <p className="text-lg text-white/50 font-light leading-relaxed max-w-md">{step.desc}</p>
              </div>
            </ScrollStep>
          ))}
        </div>
        <div className="hidden lg:block sticky top-32 h-[600px] w-full" style={{ perspective: 1000 }}>
          <StickyInteractiveBox activeStep={activeStep} setActiveStep={setActiveStep} />
        </div>
      </div>
    </section>
  );
};

// --- FEATURE CARDS (STAGGERED) ---
const FeatureCard = ({ icon: Icon, title, description }) => (
  <motion.div variants={fadeUp} className="bg-[#0a0a0a] p-10 rounded-[2rem] border border-white/5 group hover:bg-[#111] transition-colors flex flex-col gap-6">
    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center text-white/80 group-hover:scale-110 group-hover:bg-white group-hover:text-black transition-all duration-500">
      <Icon size={24} strokeWidth={1.5} />
    </div>
    <div>
      <h3 className="text-2xl font-light text-white tracking-tight mb-3">{title}</h3>
      <p className="text-white/40 leading-relaxed font-light">{description}</p>
    </div>
  </motion.div>
);

// --- MAIN LANDING PAGE COMPONENT ---
export default function Landing() {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  
  // Parallax elements
  const { scrollYProgress } = useScroll();
  const yHero = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useEffect(() => { document.documentElement.setAttribute('data-theme', 'dark'); }, []);

  const handleStartStudying = () => { navigate(isSignedIn ? '/dashboard' : '/sign-up'); };

  return (
    <div className="min-h-screen bg-[#030303] text-white overflow-x-hidden font-sans selection:bg-white selection:text-black relative">
      
      {/* Subtle Parallax Background */}
      <motion.div 
        className="absolute inset-0 pointer-events-none z-0 opacity-20"
        style={{ y: bgY }}
      >
        <div className="absolute top-0 left-1/4 w-[800px] h-[800px] bg-primary/20 blur-[150px] rounded-full mix-blend-screen" />
        <div className="absolute top-[30%] right-1/4 w-[600px] h-[600px] bg-indigo-500/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[20%] left-1/3 w-[900px] h-[900px] bg-cyan-500/10 blur-[150px] rounded-full mix-blend-screen" />
      </motion.div>

      {/* Navbar (Premium Minimal) */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-8 py-6 bg-[#030303]/80 backdrop-blur-2xl border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
            <Brain size={16} className="text-black" />
          </div>
          <span className="text-xl font-medium tracking-wide">SAGE</span>
        </div>
        <div className="flex items-center gap-6">
          {isSignedIn ? (
            <button onClick={() => navigate('/dashboard')} className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-medium hover:scale-105 transition-transform">Dashboard</button>
          ) : (
            <>
              <Link to="/login" className="text-white/50 hover:text-white text-sm transition-colors hidden sm:block">Log in</Link>
              <button onClick={() => navigate('/sign-up')} className="bg-white text-black px-6 py-2.5 rounded-full text-sm font-medium hover:scale-105 transition-transform">Sign Up</button>
            </>
          )}
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section className="pt-48 pb-32 px-6 flex flex-col items-center text-center max-w-5xl mx-auto relative z-10">
        <motion.div style={{ y: yHero }} className="w-full flex flex-col items-center">
          <motion.div variants={staggerContainer} initial="hidden" animate="show" className="flex flex-col items-center">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-mono uppercase tracking-widest mb-12">
              <Sparkles size={14} /> Next-Gen AI Companion
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-6xl md:text-8xl font-light tracking-tighter text-white mb-8 leading-[1.05]">
              Master your coursework.<br />
              <span className="text-white/40">Zero chaos.</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-xl text-white/50 mb-12 max-w-2xl leading-relaxed font-light">
              Turn dense textbooks and lecture notes into interactive study guides, live PvP battle arenas, mind maps, and audio podcasts.
            </motion.p>

            <motion.button variants={fadeUp} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleStartStudying} className="bg-white text-black text-lg font-medium px-10 py-5 rounded-full flex items-center gap-3 transition-transform cursor-pointer group">
              Get Started <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </motion.button>
          </motion.div>
        </motion.div>
      </section>

      {/* Social Proof */}
      <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1 }} className="py-16 border-y border-white/5 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-center gap-4 text-center">
          <h3 className="text-lg md:text-xl font-light text-white/60 tracking-wide">
            Join <span className="text-white font-medium">90% of scholars</span> who report higher exam grades with SAGE.
          </h3>
        </div>
      </motion.section>

      {/* Sticky Scroll Feature Flow */}
      <StickyScrollSection />

      {/* Feature Grid */}
      <section className="py-32 px-6 max-w-7xl mx-auto border-t border-white/5">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer} className="text-center mb-24">
          <motion.h2 variants={fadeUp} className="text-4xl md:text-6xl font-light tracking-tighter mb-6">Everything you need.</motion.h2>
          <motion.p variants={fadeUp} className="text-xl text-white/40 font-light max-w-2xl mx-auto">A comprehensive suite of active recall and retrieval tools.</motion.p>
        </motion.div>

        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard icon={Target} title="Spaced Repetition" description="Isolates your weakest knowledge spots and generates targeted SM-2 flashcard intervals for rapid retention." />
          <FeatureCard icon={PenTool} title="OCR Transcription" description="Snap a photo of messy chalkboard or spiral notebook sketches and let SAGE transcribe and index them instantly." />
          <FeatureCard icon={BookOpen} title="Executive Briefs" description="Ingest dense 100-page academic readings and get precise, citation-backed summaries tailored to your goals." />
        </motion.div>
      </section>

      {/* Footer CTA */}
      <footer className="pt-32 pb-12 px-6 border-t border-white/5 relative overflow-hidden flex flex-col items-center text-center">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={staggerContainer} className="max-w-3xl flex flex-col items-center">
          <motion.div variants={fadeUpSlow} className="w-20 h-20 rounded-3xl bg-white mb-10 flex items-center justify-center shadow-[0_0_100px_rgba(255,255,255,0.2)]">
            <Brain size={32} className="text-black" />
          </motion.div>
          <motion.h2 variants={fadeUpSlow} className="text-5xl md:text-7xl font-light tracking-tighter mb-6">Elevate your learning.</motion.h2>
          <motion.p variants={fadeUpSlow} className="text-xl text-white/40 font-light mb-12">Setup takes 30 seconds.</motion.p>
          <motion.button variants={fadeUpSlow} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleStartStudying} className="bg-white text-black text-lg font-medium px-12 py-5 rounded-full flex items-center gap-3 transition-transform mb-32">
            Start Your Free Trial
          </motion.button>
        </motion.div>

        <div className="w-full max-w-7xl mx-auto border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-white/30 text-sm font-light">
          <p>© 2026 SAGE Education.</p>
          <div className="flex gap-8">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
