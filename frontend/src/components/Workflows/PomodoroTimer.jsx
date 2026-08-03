import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Coffee, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';

export default function PomodoroTimer() {
  const { user } = useUser();
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes
  const [isActive, setIsActive] = useState(false);
  const [showQuizModal, setShowQuizModal] = useState(false);
  
  // Quiz state
  const [quizQuestion, setQuizQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [finished, setFinished] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(timeLeft - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      clearInterval(interval);
      setIsActive(false);
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const handleTimerComplete = async () => {
    setShowQuizModal(true);
    setLoading(true);
    setQuizQuestion(null);
    setFinished(false);
    setSelectedOption(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/progress/pomodoro-quiz/${user.id}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to generate micro-quiz");
      if (data.questions && data.questions.length > 0) {
        setQuizQuestion(data.questions[0]);
      } else {
        setErrorMsg("No notes available to quiz you on!");
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(25 * 60);
  };

  const handleAnswer = async (key) => {
    if (selectedOption) return;
    setSelectedOption(key);
    
    // Add small XP reward
    if (key === quizQuestion.correct_answer) {
      try {
        await fetch(`/api/progress/pomodoro-reward/${user.id}`, { method: 'POST' });
      } catch (err) {
        console.error("Reward failed", err);
      }
    }

    setTimeout(() => {
      setFinished(true);
    }, 1500);
  };

  const closeQuiz = () => {
    setShowQuizModal(false);
    resetTimer(); // Reset for next session
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-surface)', padding: '0.25rem 0.5rem', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)' }}>
        <div style={{ fontFamily: 'monospace', fontSize: '1.2rem', fontWeight: 'bold', color: isActive ? 'var(--primary)' : 'var(--text-primary)', width: '60px', textAlign: 'center' }}>
          {formatTime(timeLeft)}
        </div>
        <button onClick={toggleTimer} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-primary)', padding: '0.25rem' }}>
          {isActive ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button onClick={resetTimer} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.25rem' }}>
          <RotateCcw size={16} />
        </button>
      </div>

      {showQuizModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="tool-card animate-fade-in" style={{ width: '90%', maxWidth: '600px', textAlign: 'center' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>
              <Coffee /> Focus Session Complete!
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
              Time for a break! But first, a quick micro-quiz to consolidate your memory and earn bonus XP.
            </p>

            {loading && (
              <div style={{ padding: '2rem 0' }}>
                <Loader2 className="spinner" size={48} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
                <p>Generating a random question from your notes...</p>
              </div>
            )}

            {errorMsg && (
              <div style={{ color: 'var(--error)', padding: '2rem 0' }}>
                {errorMsg}
                <br /><br />
                <button onClick={closeQuiz} className="btn-secondary">Skip Break Quiz</button>
              </div>
            )}

            {!loading && quizQuestion && !finished && (
              <div style={{ textAlign: 'left' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem' }}>{quizQuestion.question}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {Object.entries(quizQuestion.options).filter(([k]) => ['A','B','C','D'].includes(k)).map(([key, value]) => {
                    let btnClass = "btn-secondary";
                    if (selectedOption === key) {
                      btnClass = key === quizQuestion.correct_answer ? "btn-primary success" : "btn-primary danger";
                    } else if (selectedOption && key === quizQuestion.correct_answer) {
                      btnClass = "btn-secondary success";
                    }

                    return (
                      <button
                        key={key}
                        className={btnClass}
                        style={{ textAlign: 'left', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        onClick={() => handleAnswer(key)}
                        disabled={selectedOption !== null}
                      >
                        <div><span style={{ fontWeight: 'bold', marginRight: '1rem' }}>{key}</span> {value}</div>
                        {selectedOption === key && key === quizQuestion.correct_answer && <CheckCircle2 color="#10b981" />}
                        {selectedOption === key && key !== quizQuestion.correct_answer && <XCircle color="#ef4444" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {finished && (
              <div style={{ padding: '2rem 0' }}>
                <CheckCircle2 size={64} color="#10b981" style={{ margin: '0 auto 1rem' }} />
                <h3 style={{ marginBottom: '1rem' }}>
                  {selectedOption === quizQuestion.correct_answer ? "Correct! +50 XP" : "Incorrect, but good try!"}
                </h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Enjoy your break!</p>
                <button onClick={closeQuiz} className="btn-primary">Take a Break</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
