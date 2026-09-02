import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Brain, BookOpen, Presentation, Check, ChevronRight } from 'lucide-react';

export default function OnboardingModal({ onClose }) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "Welcome to SAGE",
      desc: "Your intelligent study assistant. Let's take a quick tour of what you can do.",
      icon: <Sparkles className="w-12 h-12 text-emerald-400 mb-4" />,
      color: "from-emerald-500/20 to-teal-500/20"
    },
    {
      title: "Interactive Chat & Notes",
      desc: "Upload any PDF, and SAGE reads it instantly. Chat with your document or generate comprehensive study notes.",
      icon: <BookOpen className="w-12 h-12 text-emerald-400 mb-4" />,
      color: "from-emerald-500/20 to-teal-500/20"
    },
    {
      title: "Flashcards & Spaced Repetition",
      desc: "SAGE automatically generates quizzes and flashcards. Master your weak areas with our gamified workout.",
      icon: <Brain className="w-12 h-12 text-rose-400 mb-4" />,
      color: "from-rose-500/20 to-orange-500/20"
    },
    {
      title: "Mind Maps & Whiteboards",
      desc: "Visualize concepts with auto-generated mind maps, or map out your own ideas on the infinite whiteboard.",
      icon: <Presentation className="w-12 h-12 text-amber-400 mb-4" />,
      color: "from-amber-500/20 to-yellow-500/20"
    }
  ];

  const handleNext = () => {
    if (step < steps.length - 1) {
      setStep(s => s + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className={`absolute inset-0 bg-gradient-to-br ${steps[step].color} opacity-30 transition-colors duration-500`}></div>
        
        <div className="relative p-8 flex flex-col items-center text-center z-10 min-h-[300px] justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center"
            >
              {steps[step].icon}
              <h2 className="text-2xl font-bold text-white mb-3">{steps[step].title}</h2>
              <p className="text-slate-300 leading-relaxed max-w-[85%]">{steps[step].desc}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative border-t border-slate-800 bg-slate-950/50 p-4 flex justify-between items-center z-10">
          <div className="flex gap-2">
            {steps.map((_, i) => (
              <div 
                key={i} 
                className={`w-2 h-2 rounded-full transition-colors duration-300 ${i === step ? 'bg-emerald-500' : 'bg-slate-700'}`}
              ></div>
            ))}
          </div>
          <button 
            onClick={handleNext}
            className="btn-primary py-2 px-6 flex items-center gap-2"
          >
            {step === steps.length - 1 ? (
              <>Get Started <Check size={18} /></>
            ) : (
              <>Next <ChevronRight size={18} /></>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
