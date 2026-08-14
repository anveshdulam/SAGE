import React, { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { ExternalLink, RefreshCw, ListChecks, Target, Layers } from 'lucide-react';
import FlashcardMode from './FlashcardMode';

export default function QuizResults({ quizzes, userAnswers, quizResults, onRetake, onSourceClick }) {
  const [showReview, setShowReview] = useState(false);
  const [showFlashcards, setShowFlashcards] = useState(false);

  if (!quizResults || !quizzes || quizzes.length === 0) return null;

  // Calculate metrics
  const totalQuestions = quizResults.total;
  const correctAnswers = quizResults.score;
  const incorrectAnswers = totalQuestions - correctAnswers;
  const scorePercentage = Math.round((correctAnswers / totalQuestions) * 100);

  // Pie Chart Data Structure for Recharts
  const chartData = [
    { name: 'Correct', value: correctAnswers, color: 'var(--success)' }, // Emerald green
    { name: 'Incorrect', value: incorrectAnswers, color: 'var(--error)' }  // Rose red
  ];

  // Weak Topics Calculation
  const weakTopicsSet = new Set();
  quizResults.results.forEach(result => {
    if (!result.is_correct) {
      // Find the corresponding quiz to get topic_tag and source_page
      const quiz = quizzes.find(q => q.id === result.quiz_id);
      if (quiz && quiz.options?._topic_tag) {
        let topicStr = quiz.options._topic_tag;
        if (result.source_page) {
          topicStr += ` (Page ${result.source_page})`;
        }
        weakTopicsSet.add(topicStr);
      }
    }
  });
  const weakTopics = Array.from(weakTopicsSet);

  const incorrectQuizzes = quizzes.map(q => {
    const result = quizResults.results.find(r => r.quiz_id === q.id);
    if (result && !result.is_correct) {
      return {
        ...q,
        correct_answer: result.correct_answer.length === 1 ? `${result.correct_answer}) ${q.options[result.correct_answer]}` : result.correct_answer,
        explanation: result.explanation || result.diagnostic_feedback
      };
    }
    return null;
  }).filter(Boolean);

  if (showFlashcards && incorrectQuizzes.length > 0) {
    return (
      <FlashcardMode 
        questions={incorrectQuizzes} 
        onClose={() => setShowFlashcards(false)} 
        onComplete={() => setShowFlashcards(false)} 
      />
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="tool-card" style={{ textAlign: 'center' }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>Quiz Completed!</h3>
        
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          <div style={{ width: '200px', height: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-main)' }}
                  itemStyle={{ color: 'var(--text-main)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'flex-start' }}>
            <div style={{ fontSize: '3rem', fontWeight: 800, color: scorePercentage >= 70 ? 'var(--success)' : 'var(--warning)' }}>
              {scorePercentage}%
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ padding: '0.5rem 1rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '8px' }}>
                <strong>{correctAnswers}</strong> Correct
              </div>
              <div style={{ padding: '0.5rem 1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--error)', borderRadius: '8px' }}>
                <strong>{incorrectAnswers}</strong> Incorrect
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Weak Topics */}
      {weakTopics.length > 0 && (
        <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: 'var(--radius-md)', padding: '1.25rem' }}>
          <h4 style={{ fontWeight: 600, color: 'var(--accent)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={18} /> Recommended Review Topics:
          </h4>
          <ul style={{ listStyleType: 'disc', paddingLeft: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {weakTopics.map((topic, i) => (
              <li key={i}>{topic}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
        <button 
          onClick={() => setShowReview(!showReview)} 
          className="btn-secondary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <ListChecks size={18} /> {showReview ? 'Hide Answers' : 'Review Answers'}
        </button>
        {incorrectQuizzes.length > 0 && (
          <button 
            onClick={() => setShowFlashcards(true)} 
            className="btn-secondary text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10" 
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Layers size={18} /> Practice Weaknesses
          </button>
        )}
        <button 
          onClick={onRetake} 
          className="btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <RefreshCw size={18} /> Retake Quiz
        </button>
      </div>

      {/* Review Answers List */}
      {showReview && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
          {quizzes.map((quiz, index) => {
            const result = quizResults.results.find(r => r.quiz_id === quiz.id);
            const userAnswer = userAnswers[quiz.id]?.answer;
            if (!result) return null;

            return (
              <div key={quiz.id} className="tool-card" style={{ border: result.is_correct ? '1px solid var(--success)' : '1px solid var(--error)' }}>
                <p style={{ fontWeight: 500, marginBottom: '1rem' }}>{index + 1}. {quiz.question}</p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                  {/* Show their selected answer */}
                  <div style={{ padding: '0.75rem', borderRadius: '4px', fontSize: '0.875rem', background: result.is_correct ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: result.is_correct ? 'var(--success)' : 'var(--error)' }}>
                    <strong>Your Answer:</strong> {userAnswer}) {quiz.options[userAnswer] || userAnswer}
                  </div>
                  
                  {/* Show correct answer if they were wrong */}
                  {!result.is_correct && (
                    <div style={{ padding: '0.75rem', borderRadius: '4px', fontSize: '0.875rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
                      <strong>Correct Answer:</strong> {result.correct_answer}) {quiz.options[result.correct_answer] || result.correct_answer}
                    </div>
                  )}
                </div>

                {/* Explanation */}
                {(result.explanation || result.diagnostic_feedback) && (
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                    <strong>Explanation: </strong>
                    {result.explanation || result.diagnostic_feedback}
                  </div>
                )}
                
                {/* Distractor Rationale */}
                {!result.is_correct && result.distractor_rationale && (
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                    <strong>Why your answer was wrong: </strong>
                    {result.distractor_rationale}
                  </div>
                )}

                {result.source_page && (
                  <button 
                    onClick={() => onSourceClick(result.source_page)}
                    style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem', background: 'rgba(245, 158, 11, 0.15)', borderRadius: '4px', color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', border: '1px solid rgba(245, 158, 11, 0.3)', cursor: 'pointer', fontWeight: 600 }}
                  >
                    <ExternalLink size={12} /> Jump to Page {result.source_page}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
