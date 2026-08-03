import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Dumbbell, X, Loader2, CheckCircle2, XCircle } from 'lucide-react';

export default function WeaknessWorkoutModal({ onClose, onComplete }) {
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const fetchWorkout = async () => {
      try {
        const res = await fetch(`/api/progress/srs-quiz/${user.id}`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to generate workout");
        setQuestions(data.questions || []);
      } catch (err) {
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkout();
  }, [user]);

  const handleAnswer = (optionKey) => {
    if (selectedOption) return;
    setSelectedOption(optionKey);

    const question = questions[currentIndex];
    const isCorrect = optionKey === question.correct_answer;
    
    setAnswers(prev => [...prev, { review_id: question.id, is_correct: isCorrect }]);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedOption(null);
      } else {
        finishWorkout([...answers, { review_id: question.id, is_correct: isCorrect }]);
      }
    }, 2000);
  };

  const finishWorkout = async (finalAnswers) => {
    setFinished(true);
    try {
      await fetch(`/api/progress/srs-submit/${user.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalAnswers)
      });
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="tool-card animate-fade-in" style={{ width: '90%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
          <X size={24} />
        </button>

        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', color: '#ef4444' }}>
          <Dumbbell /> Weakness Workout
        </h2>

        {loading && (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <Loader2 className="spinner" size={48} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
            <p>Generating targeted questions for your weaknesses...</p>
          </div>
        )}

        {errorMsg && (
          <div style={{ color: 'var(--error)', textAlign: 'center', padding: '2rem' }}>{errorMsg}</div>
        )}

        {!loading && !errorMsg && questions.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p>You have no weaknesses due for review today! Great job!</p>
          </div>
        )}

        {!loading && questions.length > 0 && !finished && (
          <div>
            <div style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>
              Question {currentIndex + 1} of {questions.length}
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '2rem' }}>{questions[currentIndex].question}</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {Object.entries(questions[currentIndex].options).filter(([k]) => ['A','B','C','D'].includes(k)).map(([key, value]) => {
                let btnClass = "btn-secondary";
                const q = questions[currentIndex];
                if (selectedOption === key) {
                  btnClass = key === q.correct_answer ? "btn-primary success" : "btn-primary danger";
                } else if (selectedOption && key === q.correct_answer) {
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
                    {selectedOption === key && key === q.correct_answer && <CheckCircle2 color="#10b981" />}
                    {selectedOption === key && key !== q.correct_answer && <XCircle color="#ef4444" />}
                  </button>
                );
              })}
            </div>

            {selectedOption && (
              <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius)' }}>
                <strong>Explanation:</strong> {questions[currentIndex].explanation}
              </div>
            )}
          </div>
        )}

        {finished && (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <CheckCircle2 size={64} color="#10b981" style={{ margin: '0 auto 1rem' }} />
            <h2 style={{ marginBottom: '1rem' }}>Workout Complete!</h2>
            <p style={{ color: 'var(--text-muted)' }}>Your spaced repetition intervals have been updated. See you tomorrow!</p>
          </div>
        )}
      </div>
    </div>
  );
}
