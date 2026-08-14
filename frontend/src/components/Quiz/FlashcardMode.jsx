import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, RotateCcw, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default function FlashcardMode({ questions, onClose, onComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [results, setResults] = useState({ knewIt: 0, stillLearning: 0 });

  const currentQ = questions[currentIndex];

  const handleNext = (status) => {
    setIsFlipped(false);
    
    setResults(prev => ({
      ...prev,
      [status === 'knew' ? 'knewIt' : 'stillLearning']: prev[status === 'knew' ? 'knewIt' : 'stillLearning'] + 1
    }));
    
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
      } else {
        setCompleted(true);
      }
    }, 150);
  };

  if (completed) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-6 animate-fade-in">
        <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center">
          <Check size={32} />
        </div>
        <h2 className="text-2xl font-bold text-white font-['Outfit']">Practice Complete!</h2>
        <div className="flex gap-6 text-center">
          <div>
            <p className="text-3xl font-bold text-emerald-400">{results.knewIt}</p>
            <p className="text-sm text-slate-400">Mastered</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-amber-400">{results.stillLearning}</p>
            <p className="text-sm text-slate-400">Still Learning</p>
          </div>
        </div>
        <button onClick={onComplete} className="btn-primary mt-4">
          Return to Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center max-w-2xl mx-auto w-full">
      <div className="flex justify-between items-center w-full mb-6 text-slate-400">
        <button onClick={onClose} className="hover:text-white transition-colors flex items-center gap-2">
          <ArrowLeft size={16} /> Back
        </button>
        <span className="font-['Outfit'] text-sm tracking-widest uppercase">
          Card {currentIndex + 1} of {questions.length}
        </span>
        <div className="w-16"></div>
      </div>

      <div 
        className="w-full aspect-[4/3] max-h-[400px] cursor-pointer"
        style={{ perspective: '1000px' }}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        <motion.div
          className="w-full h-full relative"
          style={{ transformStyle: 'preserve-3d' }}
          animate={{ rotateY: isFlipped ? 180 : 0 }}
          transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
        >
          {/* Front */}
          <div 
            className="absolute inset-0 w-full h-full glass-panel rounded-2xl p-8 flex flex-col items-center justify-center text-center shadow-xl border border-slate-700/50 hover:border-emerald-500/50 transition-colors"
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          >
            <span className="absolute top-4 left-4 text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full">
              Question
            </span>
            <div className="prose prose-invert max-w-none text-lg">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                {currentQ.question_text || currentQ.question}
              </ReactMarkdown>
            </div>
            <p className="absolute bottom-6 text-slate-500 flex items-center gap-2 text-sm animate-pulse">
              <RotateCcw size={14} /> Click to reveal answer
            </p>
          </div>

          {/* Back */}
          <div 
            className="absolute inset-0 w-full h-full glass-panel rounded-2xl p-8 flex flex-col items-center justify-center shadow-xl border border-emerald-500/30 overflow-y-auto custom-scrollbar"
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <span className="absolute top-4 left-4 text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full">
              Answer
            </span>
            <div className="prose prose-invert max-w-none w-full mt-6 text-left">
              <h3 className="text-xl text-emerald-400 border-b border-slate-700 pb-4 mb-4">
                {currentQ.correct_answer}
              </h3>
              {currentQ.explanation && (
                <div className="text-slate-300 text-sm leading-relaxed mt-4">
                  <strong>Explanation:</strong>
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                     {currentQ.explanation}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isFlipped && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex gap-4 mt-8 w-full"
          >
            <button 
              onClick={(e) => { e.stopPropagation(); handleNext('stillLearning'); }}
              className="flex-1 glass-panel border border-amber-500/30 hover:border-amber-400 hover:bg-amber-500/10 text-amber-400 py-4 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold"
            >
              <X size={20} /> Still Learning
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleNext('knew'); }}
              className="flex-1 glass-panel border border-emerald-500/30 hover:border-emerald-400 hover:bg-emerald-500/10 text-emerald-400 py-4 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold"
            >
              <Check size={20} /> I Knew It
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
