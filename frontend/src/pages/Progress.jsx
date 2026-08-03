import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar
} from 'recharts';
import { Award, Target, Zap, Trophy, Activity, BookOpen, Brain, Clock, Shield } from 'lucide-react';
import Skeleton from '../components/Common/Skeleton';

export default function Progress() {
  const { user } = useUser();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/progress/analytics/${user.id}`);
        if (!response.ok) throw new Error("Failed to fetch analytics");
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user]);

  if (loading) {
    return (
      <div className="h-full flex flex-col p-6 overflow-y-auto max-w-7xl mx-auto space-y-6">
        <div className="flex gap-4">
          <Skeleton type="card" className="h-32 flex-1" />
          <Skeleton type="card" className="h-32 flex-1" />
          <Skeleton type="card" className="h-32 flex-1" />
          <Skeleton type="card" className="h-32 flex-1" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton type="card" className="h-96" />
          <Skeleton type="card" className="h-96" />
          <Skeleton type="card" className="h-80 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { stats, performanceData, topicData, heatmapData } = data;

  return (
    <div className="h-full flex flex-col p-6 overflow-y-auto max-w-7xl mx-auto space-y-8 pb-20">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-display text-text-primary">Your Progress</h1>
        <p className="text-text-muted font-sans mt-1">Track your learning journey and mastery levels.</p>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-white/10 p-5 rounded-2xl flex items-center gap-4 hairline-elevation hover:border-primary/40 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center relative overflow-hidden">
            <Trophy size={24} className="relative z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-[200%] animate-sheen"></div>
          </div>
          <div>
            <p className="text-sm text-text-muted font-sans">Total XP</p>
            <p className="text-2xl font-bold text-text-primary font-mono">{stats.xp_points}</p>
          </div>
        </div>

        <div className="bg-surface border border-white/10 p-5 rounded-2xl flex items-center gap-4 hairline-elevation hover:border-primary/40 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-ember/20 text-ember flex items-center justify-center">
            <Zap size={24} />
          </div>
          <div>
            <p className="text-sm text-text-muted font-sans">Current Streak</p>
            <p className="text-2xl font-bold text-text-primary font-mono">{stats.current_streak} days</p>
          </div>
        </div>

        <div className="bg-surface border border-white/10 p-5 rounded-2xl flex items-center gap-4 hairline-elevation hover:border-primary/40 transition-colors relative overflow-hidden">
          <div className="w-12 h-12 bg-hp-full/20 text-hp-full flex items-center justify-center relative shadow-lg border border-hp-full/30" style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}>
            <Shield size={20} className="relative z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent w-[200%] animate-sheen"></div>
          </div>
          <div>
            <p className="text-sm text-text-muted font-sans">Current Rank</p>
            <p className="text-xl font-bold text-text-primary font-display truncate">{stats.rank}</p>
          </div>
        </div>

        <div className="bg-surface border border-white/10 p-5 rounded-2xl flex items-center gap-4 hairline-elevation hover:border-primary/40 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-citation/20 text-citation flex items-center justify-center">
            <Target size={24} />
          </div>
          <div>
            <p className="text-sm text-text-muted font-sans">Matches Won</p>
            <p className="text-2xl font-bold text-text-primary font-mono">{stats.matches_won}</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Quiz Performance Over Time */}
        <div className="bg-surface border border-white/10 p-6 rounded-2xl flex flex-col hairline-elevation">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="text-primary" size={20} />
            <h2 className="text-lg font-bold text-text-primary font-display">Accuracy Trend</h2>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--arcane))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--arcane))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--text-muted)/0.2)" vertical={false} />
                <XAxis dataKey="date" stroke="hsl(var(--text-muted))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--text-muted))" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--bg))', border: '1px solid hsl(var(--text-muted)/0.2)', borderRadius: '8px', color: 'hsl(var(--text-primary))' }}
                  itemStyle={{ color: 'hsl(var(--arcane))' }}
                />
                <Area type="monotone" dataKey="score" stroke="hsl(var(--arcane))" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Topic Mastery Radar */}
        <div className="bg-surface border border-white/10 p-6 rounded-2xl flex flex-col hairline-elevation">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="text-citation" size={20} />
            <h2 className="text-lg font-bold text-text-primary font-display">Topic Mastery</h2>
          </div>
          <div className="flex-1 min-h-[300px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={topicData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="topic" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Mastery" dataKey="score" stroke="#c084fc" strokeWidth={2} fill="#c084fc" fillOpacity={0.4} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f8fafc' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heatmap/Activity Calendar Mock */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="text-emerald-400" size={20} />
            <h2 className="text-lg font-bold text-white font-['Outfit']">Activity History (Last 30 Days)</h2>
          </div>
          <div className="flex gap-2 flex-wrap max-w-full">
            {heatmapData.map((day, i) => {
              // Determine color intensity based on count
              let bg = 'bg-slate-800';
              if (day.count > 10) bg = 'bg-emerald-500';
              else if (day.count > 5) bg = 'bg-emerald-500/60';
              else if (day.count > 0) bg = 'bg-emerald-500/30';

              return (
                <div 
                  key={i} 
                  className={`w-5 h-5 rounded-sm ${bg} transition-colors hover:ring-2 ring-white/20`}
                  title={`${day.date}: ${day.count} activities`}
                />
              )
            })}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <span>Less</span>
            <div className="flex gap-1">
              <div className="w-3 h-3 rounded-sm bg-slate-800" />
              <div className="w-3 h-3 rounded-sm bg-emerald-500/30" />
              <div className="w-3 h-3 rounded-sm bg-emerald-500/60" />
              <div className="w-3 h-3 rounded-sm bg-emerald-500" />
            </div>
            <span>More</span>
          </div>
        </div>

      </div>
    </div>
  );
}
