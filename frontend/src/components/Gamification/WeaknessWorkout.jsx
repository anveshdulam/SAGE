import React from 'react';
import { Dumbbell } from 'lucide-react';

export default function WeaknessWorkout({ srsDue, onStart }) {
  if (!srsDue || srsDue.length === 0) return null;

  return (
    <div className="tool-card" style={{ 
      borderLeft: '4px solid var(--error)',
      background: 'rgba(239,68,68,0.05)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--error)', marginBottom: '0.5rem' }}>
            <Dumbbell size={20} /> Weakness Workout Due!
          </h3>
          <p style={{ color: 'var(--text-muted)' }}>
            You have {srsDue.length} concepts that you previously struggled with ready for review.
          </p>
        </div>
        <button className="btn-primary" style={{ background: 'var(--error)', borderColor: 'var(--error)' }} onClick={onStart}>
          Start Workout
        </button>
      </div>
    </div>
  );
}
