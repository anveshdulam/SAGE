import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Brain, MessageSquare, Layers, ArrowRight, ShieldCheck, 
  Sparkles, Swords, Volume2, Zap, Play, CheckCircle2, ChevronRight
} from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';

// --- ANIMATION VARIANTS ---
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

// --- HERO COMPONENT ---
const Hero = ({ isSignedIn, navigate }) => {
  return (
    <section className="relative min-h-[90vh] flex flex-col items-center justify-center pt-32 pb-20 px-6 overflow-hidden">
      {/* Animated Mesh Gradient Background (Superb Design) */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-[10%] -left-[10%] w-[60vw] h-[60vw] bg-primary/20 blur-[120px] rounded-full mix-blend-screen opacity-50" 
        />
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, -5, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute top-[20%] -right-[10%] w-[50vw] h-[50vw] bg-emerald-500/20 blur-[120px] rounded-full mix-blend-screen opacity-40" 
        />
        <div className="absolute inset-0 bg-[#030303]/80 backdrop-blur-[50px] mask-image-radial-gradient"></div>
        {/* Subtle Grid overlay */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGcgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iMC4wMyIgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIj48cGF0aCBkPSJNMCAwaDYwdjYwSDBWMHptMzAgMGgwdjYwaDBWMHoiLz48cGF0aCBkPSJNMCAzMGg2MHYwSDB6Ii8+PC9nPjwvc3ZnPg==')] [mask-image:linear-gradient(to_bottom,white,transparent)] z-0" />
      </div>

      <motion.div 
        variants={staggerContainer} initial="hidden" animate="visible"
        className="relative z-10 max-w-5xl mx-auto text-center flex flex-col items-center"
      >
        <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/80 text-sm mb-8 backdrop-blur-md">
          <Sparkles size={16} className="text-primary" />
          <span>SAGE Engine 4.0 is now live</span>
          <ArrowRight size={14} className="ml-1 opacity-50" />
        </motion.div>

        <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl lg:text-8xl font-medium tracking-tighter text-white leading-[1.1] mb-6">
          Master your <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-emerald-400 to-teal-400">coursework.</span><br/>
          Zero chaos.
        </motion.h1>

        <motion.p variants={fadeUp} className="text-lg md:text-xl text-white/50 font-light max-w-2xl leading-relaxed mb-10">
          Upload your syllabus and textbooks. SAGE transforms them into an interactive knowledge engine with precise RAG, audio podcasts, and PvP arenas.
        </motion.p>

        <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center gap-4">
          <button onClick={() => navigate(isSignedIn ? '/dashboard' : '/sign-up')} className="group relative px-8 py-4 bg-white text-black rounded-full font-medium text-base hover:scale-105 transition-all shadow-[0_0_40px_rgba(255,255,255,0.2)] flex items-center gap-2">
            Start Studying Free
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
          <a href="#features" className="px-8 py-4 bg-white/5 border border-white/10 text-white rounded-full font-medium text-base hover:bg-white/10 transition-colors">
            Explore Features
          </a>
        </motion.div>
      </motion.div>

      {/* Floating Mockup / Dashboard Preview */}
      <motion.div 
        initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-6xl mt-20"
        style={{ perspective: 1200 }}
      >
        <div className="relative rounded-2xl md:rounded-[2rem] overflow-hidden border border-white/10 bg-[#0a0a0a]/80 shadow-[0_0_80px_rgba(0,0,0,0.8)] backdrop-blur-xl transform rotate-x-[15deg] scale-105 hover:rotate-x-[0deg] transition-all duration-700 ease-out group">
          
          {/* Faux Browser Chrome */}
          <div className="h-12 border-b border-white/10 bg-[#111]/50 flex items-center px-4 gap-2 backdrop-blur-md">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-white/20"></div>
              <div className="w-3 h-3 rounded-full bg-white/20"></div>
              <div className="w-3 h-3 rounded-full bg-white/20"></div>
            </div>
            <div className="mx-auto px-24 py-1.5 rounded-md bg-white/5 border border-white/5 text-[10px] font-mono text-white/30 hidden sm:block">sage.ai / dashboard</div>
          </div>

          <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-6 h-[400px]">
            {/* Sidebar Mock */}
            <div className="col-span-1 border-r border-white/5 pr-6 hidden md:flex flex-col gap-6">
              <div className="flex items-center gap-2 mb-4">
                 <Brain size={18} className="text-primary" />
                 <span className="font-semibold text-white/90 tracking-wide text-sm">SAGE</span>
              </div>
              <div className="flex flex-col gap-3">
                 <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white/90 text-xs">
                    <MessageSquare size={14} className="text-white/50" /> Chat
                 </div>
                 <div className="flex items-center gap-3 px-3 py-2 text-white/40 text-xs hover:text-white/80 transition-colors">
                    <Layers size={14} /> Knowledge Graph
                 </div>
                 <div className="flex items-center gap-3 px-3 py-2 text-white/40 text-xs hover:text-white/80 transition-colors">
                    <Swords size={14} /> Combat Arena
                 </div>
              </div>
            </div>
            
            {/* Main Content Mock */}
            <div className="col-span-3 flex flex-col gap-6">
              {/* Top Banner mock */}
              <div className="h-32 w-full bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 rounded-xl p-5 flex flex-col justify-between relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[40px] rounded-full"></div>
                 <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-primary" />
                    <span className="text-primary font-medium text-sm">Active Session</span>
                 </div>
                 <div>
                    <div className="h-4 w-1/3 bg-white/20 rounded-sm mb-2"></div>
                    <div className="h-3 w-1/4 bg-white/10 rounded-sm"></div>
                 </div>
              </div>
              
              {/* Bottom Split mock */}
              <div className="flex gap-4 h-32">
                <div className="flex-1 bg-[#111] rounded-xl border border-white/5 p-4 flex flex-col justify-center gap-3">
                   <div className="flex items-center justify-between">
                      <div className="h-3 w-16 bg-white/20 rounded-sm"></div>
                      <Volume2 size={14} className="text-amber-400/50" />
                   </div>
                   <div className="flex items-end gap-1 h-12">
                     {[30,50,40,70,50,90,40,60].map((h, i) => (
                        <div key={i} className="w-1.5 bg-amber-400/30 rounded-full" style={{ height: `${h}%` }}></div>
                     ))}
                   </div>
                </div>
                <div className="flex-1 bg-[#111] rounded-xl border border-white/5 p-4 flex flex-col justify-between">
                   <div className="flex items-center justify-between">
                      <div className="h-3 w-20 bg-white/20 rounded-sm"></div>
                      <ShieldCheck size={14} className="text-emerald-400/50" />
                   </div>
                   <div className="flex flex-col gap-2">
                     <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full w-[75%] bg-emerald-400/50 rounded-full"></div>
                     </div>
                     <div className="text-[10px] text-white/30 font-mono text-right">75% MASTERY</div>
                   </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Glow effect on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-primary/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"></div>
        </div>
      </motion.div>
    </section>
  );
};

// --- MARQUEE COMPONENT ---
const Marquee = () => {
  const items = [
    "Powered by Gemini 1.5 Pro",
    "Strict Retrieval-Augmented Generation",
    "Real-time WebSockets",
    "Zero Hallucinations",
    "Instant Syllabus Parsing",
    "Multi-Agent AI Tutors"
  ];

  return (
    <div className="w-full border-y border-white/5 bg-[#050505] py-4 overflow-hidden relative flex">
      <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#030303] to-transparent z-10"></div>
      <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#030303] to-transparent z-10"></div>
      
      <motion.div 
        animate={{ x: [0, -1035] }} // Approximated width for infinite loop
        transition={{ ease: "linear", duration: 20, repeat: Infinity }}
        className="flex gap-12 items-center whitespace-nowrap pl-12"
      >
        {[...items, ...items].map((text, i) => (
          <div key={i} className="flex items-center gap-3">
            <CheckCircle2 size={16} className="text-primary/50" />
            <span className="text-sm font-mono text-white/50 uppercase tracking-widest">{text}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};

// --- BENTO BOX GRID COMPONENT ---
const BentoGrid = () => {
  return (
    <section id="features" className="py-32 px-6 max-w-7xl mx-auto">
      <div className="text-center mb-20">
        <h2 className="text-3xl md:text-5xl font-medium tracking-tight text-white mb-6">Designed for mastery.</h2>
        <p className="text-white/40 text-lg max-w-2xl mx-auto font-light">Every feature is meticulously engineered to transform passive reading into active, high-retention learning.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[320px]">
        
        {/* Bento Item 1: RAG Engine (Large) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
          className="md:col-span-2 md:row-span-2 bg-[#0a0a0a] rounded-[2rem] border border-white/10 p-8 flex flex-col relative overflow-hidden group hover:border-white/20 transition-colors"
        >
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/10 blur-[100px] rounded-full pointer-events-none group-hover:bg-primary/20 transition-colors duration-700"></div>
          
          <div className="relative z-10 mb-8">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-6">
              <Brain size={24} className="text-primary" />
            </div>
            <h3 className="text-3xl font-medium text-white mb-3">Contextual RAG Engine</h3>
            <p className="text-white/50 text-lg leading-relaxed max-w-md font-light">
              Stop relying on generic AI. SAGE reads your specific uploaded textbooks and restricts its answers exclusively to your syllabus, citing exact pages.
            </p>
          </div>

          <div className="mt-auto relative z-10 flex flex-col gap-4">
            <div className="self-end bg-[#1a1a1a] p-4 rounded-2xl rounded-br-sm border border-white/5 text-white/80 max-w-[80%] text-sm">
              Summarize chapter 4 on cellular respiration.
            </div>
            <div className="self-start flex gap-3 max-w-[90%]">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <Sparkles size={14} className="text-primary" />
              </div>
              <div className="bg-transparent text-white/90 p-4 border border-white/10 rounded-2xl rounded-tl-sm bg-[#111] text-sm leading-relaxed">
                <span className="block mb-3">Based on your textbook (Page 112), cellular respiration involves three main stages: Glycolysis, the Krebs Cycle, and the Electron Transport Chain.</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded text-xs font-mono">
                  <ShieldCheck size={12} /> Verified from Syllabus
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bento Item 2: Audio Podcasts */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}
          className="md:col-span-1 md:row-span-1 bg-[#0a0a0a] rounded-[2rem] border border-white/10 p-8 flex flex-col relative overflow-hidden group hover:border-white/20 transition-colors"
        >
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-amber-500/10 to-transparent pointer-events-none group-hover:from-amber-500/20 transition-colors duration-700"></div>
          
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-5">
              <Volume2 size={20} className="text-amber-400" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2">Audio Podcasts</h3>
            <p className="text-white/50 text-sm font-light">Turn dry research papers into engaging, two-host audio discussions.</p>
          </div>

          <div className="mt-auto relative z-10 bg-[#111] border border-white/5 p-4 rounded-xl flex items-center justify-between">
            <div className="flex gap-1 items-end h-8">
              {[40, 80, 60, 100, 50, 90, 70].map((h, i) => (
                <motion.div 
                  key={i} 
                  animate={{ height: [`${h * 0.4}%`, `${h}%`, `${h * 0.4}%`] }} 
                  transition={{ repeat: Infinity, duration: 0.8 + (i % 3) * 0.2, ease: "easeInOut" }} 
                  className="w-1.5 rounded-full bg-amber-400/80" 
                />
              ))}
            </div>
            <button className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 transition-transform">
              <Play size={14} className="ml-0.5" />
            </button>
          </div>
        </motion.div>

        {/* Bento Item 3: PvP Arena */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }}
          className="md:col-span-1 md:row-span-1 bg-[#0a0a0a] rounded-[2rem] border border-white/10 p-8 flex flex-col relative overflow-hidden group hover:border-white/20 transition-colors"
        >
          <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-rose-500/10 via-transparent to-transparent pointer-events-none group-hover:from-rose-500/20 transition-colors duration-700"></div>
          
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-5">
              <Swords size={20} className="text-rose-400" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2">Combat Arena</h3>
            <p className="text-white/50 text-sm font-light">Test your active recall under real-time pressure in 1v1 PvP duels.</p>
          </div>

          <div className="mt-auto relative z-10 flex justify-between items-center bg-[#111] p-4 rounded-xl border border-white/5">
             <div className="flex flex-col items-center gap-1">
                <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=user1`} alt="Player 1" className="w-10 h-10 rounded bg-white/10" />
                <span className="text-[10px] text-white/50 font-mono">1420 XP</span>
             </div>
             <div className="text-rose-500 font-bold italic text-xl">VS</div>
             <div className="flex flex-col items-center gap-1">
                <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=user2`} alt="Player 2" className="w-10 h-10 rounded bg-white/10" />
                <span className="text-[10px] text-white/50 font-mono">1380 XP</span>
             </div>
          </div>
        </motion.div>

        {/* Bento Item 4: Knowledge Graph */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.3 }}
          className="md:col-span-3 md:row-span-1 bg-[#0a0a0a] rounded-[2rem] border border-white/10 p-8 flex flex-col md:flex-row items-center gap-12 relative overflow-hidden group hover:border-white/20 transition-colors"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-teal-500/5 to-transparent pointer-events-none group-hover:via-teal-500/10 transition-colors duration-700"></div>
          
          <div className="relative z-10 md:w-1/3">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-6">
              <Layers size={24} className="text-teal-400" />
            </div>
            <h3 className="text-2xl font-medium text-white mb-3">Knowledge Graphs</h3>
            <p className="text-white/50 text-base leading-relaxed font-light">
              Instantly map out complex theories. SAGE analyzes your documents and draws conceptual connections automatically.
            </p>
          </div>

          <div className="relative z-10 md:w-2/3 h-full min-h-[160px] flex items-center justify-center w-full">
            {/* Mock Graph Network */}
            <div className="relative w-full max-w-sm">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border border-teal-500/20"></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border border-teal-500/10 border-dashed animate-[spin_20s_linear_infinite]"></div>
              
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 bg-white text-black text-xs font-medium rounded-full shadow-[0_0_20px_rgba(34,211,238,0.3)] z-20">Central Concept</div>
              
              <div className="absolute top-0 left-1/4 px-3 py-1.5 bg-[#111] text-teal-400 text-[10px] font-mono border border-teal-500/30 rounded-full z-10">Node A</div>
              <div className="absolute bottom-4 right-1/4 px-3 py-1.5 bg-[#111] text-teal-400 text-[10px] font-mono border border-teal-500/30 rounded-full z-10">Node B</div>
              <div className="absolute top-1/2 right-0 px-3 py-1.5 bg-[#111] text-teal-400 text-[10px] font-mono border border-teal-500/30 rounded-full z-10">Node C</div>
              
              {/* Connecting lines (SVG) */}
              <svg className="absolute inset-0 w-full h-full -z-10" style={{ pointerEvents: 'none' }}>
                 <line x1="50%" y1="50%" x2="30%" y2="20%" stroke="rgba(34,211,238,0.2)" strokeWidth="1" strokeDasharray="4" />
                 <line x1="50%" y1="50%" x2="70%" y2="80%" stroke="rgba(34,211,238,0.2)" strokeWidth="1" strokeDasharray="4" />
                 <line x1="50%" y1="50%" x2="90%" y2="50%" stroke="rgba(34,211,238,0.2)" strokeWidth="1" strokeDasharray="4" />
              </svg>
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
};

// --- FOOTER COMPONENT ---
const Footer = () => (
  <footer className="border-t border-white/5 bg-[#030303] pt-20 pb-10">
    <div className="max-w-7xl mx-auto px-6">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10 mb-16">
        <div className="col-span-2 lg:col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <Brain size={24} className="text-white" />
            <span className="text-xl font-medium tracking-tight text-white">SAGE</span>
          </div>
          <p className="text-white/40 text-sm leading-relaxed max-w-sm mb-6">
            The next-generation AI companion for students. Transforming chaotic coursework into actionable mastery.
          </p>
          <div className="flex gap-4">
            <a href="#" className="text-white/40 hover:text-white transition-colors">Twitter</a>
            <a href="#" className="text-white/40 hover:text-white transition-colors">Discord</a>
          </div>
        </div>
        
        <div>
          <h4 className="text-white font-medium mb-4 text-sm">Product</h4>
          <ul className="flex flex-col gap-3 text-sm text-white/40">
            <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Changelog</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Documentation</a></li>
          </ul>
        </div>
        
        <div>
          <h4 className="text-white font-medium mb-4 text-sm">Company</h4>
          <ul className="flex flex-col gap-3 text-sm text-white/40">
            <li><a href="#" className="hover:text-white transition-colors">About</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
          </ul>
        </div>
        
        <div>
          <h4 className="text-white font-medium mb-4 text-sm">Legal</h4>
          <ul className="flex flex-col gap-3 text-sm text-white/40">
            <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
          </ul>
        </div>
      </div>
      
      <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-white/30 text-xs">© 2026 SAGE AI. All rights reserved.</p>
        <div className="flex items-center gap-2 text-xs text-white/30">
          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
          All systems operational
        </div>
      </div>
    </div>
  </footer>
);

// --- MAIN LANDING PAGE COMPONENT ---
export default function Landing() {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { 
    document.documentElement.setAttribute('data-theme', 'dark'); 
  }, []);

  return (
    <div className="min-h-screen bg-[#030303] text-white overflow-x-hidden font-sans selection:bg-white selection:text-black">
      
      {/* Navbar (Premium Minimal) */}
      <motion.nav initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 }} className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-8 py-5 bg-[#030303]/80 backdrop-blur-2xl border-b border-white/5">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({top:0, behavior:'smooth'})}>
          <Brain size={24} className="text-white" />
          <span className="text-xl font-medium tracking-tight">SAGE</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:block">Log in</Link>
          <button 
            onClick={() => navigate(isSignedIn ? '/dashboard' : '/sign-up')}
            className="px-5 py-2 bg-white text-black rounded-full text-sm font-medium hover:scale-105 transition-transform"
          >
            {isSignedIn ? 'Dashboard' : 'Sign Up'}
          </button>
        </div>
      </motion.nav>

      <Hero isSignedIn={isSignedIn} navigate={navigate} />
      <Marquee />
      <BentoGrid />
      <Footer />

    </div>
  );
}
