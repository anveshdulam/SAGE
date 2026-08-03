import React from 'react';
import { Flame, Star, Trophy } from 'lucide-react';

export default function GamificationBanner({ stats }) {
  if (!stats) return null;

  return (
    <div className="tool-card" style={{ 
      display: 'flex', 
      justifyContent: 'space-around', 
      alignItems: 'center',
      background: 'linear-gradient(135deg, rgba(37,99,235,0.1) 0%, rgba(147,51,234,0.1) 100%)',
      border: '1px solid rgba(147,51,234,0.3)'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f59e0b', fontSize: '1.5rem', fontWeight: 'bold' }}>
          <Flame fill="#f59e0b" /> {stats.current_streak} Days
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Current Streak</div>
      </div>

      <div style={{ width: '1px', height: '40px', background: 'var(--border)' }}></div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#10b981', fontSize: '1.5rem', fontWeight: 'bold' }}>
          <Star fill="#10b981" /> {stats.xp_points} XP
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Total Experience</div>
      </div>

      <div style={{ width: '1px', height: '40px', background: 'var(--border)' }}></div>

      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#8b5cf6', fontSize: '1.5rem', fontWeight: 'bold' }}>
          <Trophy fill="#8b5cf6" /> {stats.rank}
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Current Rank</div>
      </div>
    </div>
  );
}
