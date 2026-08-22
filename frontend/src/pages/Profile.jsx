import React, { useState, useEffect } from 'react'
import { useUser } from '@clerk/clerk-react'
import { 
  User, Shield, Trophy, Flame, Zap, Award, Calendar, 
  BookOpen, Swords, Clock, CheckCircle2, Star, Sparkles, 
  Share2, Edit3, Settings as SettingsIcon, Heart, TrendingUp,
  RefreshCw, Lock
} from 'lucide-react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user } = useUser()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfileData = async () => {
    setLoading(true)
    try {
      const clerkId = user?.id || 'current_user'
      const res = await fetch(`/api/progress/analytics/${clerkId}`)
      if (res.ok) {
        const data = await res.json()
        setAnalytics(data)
      } else {
        console.warn("Could not fetch analytics, defaulting")
      }
    } catch (err) {
      console.error("Failed to load profile data", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfileData()
  }, [user?.id])

  const statsData = analytics?.stats || {
    xp_points: 0,
    current_streak: 0,
    rank: 'Novice',
    matches_played: 0,
    matches_won: 0
  }

  const notebooksCount = analytics?.notebooks_count || 0
  const heatmapDays = analytics?.heatmapData || []
  const badges = analytics?.badges || []

  // Dynamic Level Calculation
  const currentXP = statsData.xp_points || 0
  const currentLevel = Math.max(1, Math.floor(currentXP / 250) + 1)
  const nextLevelXP = currentLevel * 250
  const prevLevelXP = (currentLevel - 1) * 250
  const levelProgressXP = currentXP - prevLevelXP
  const levelBracketXP = 250
  const progressPercent = Math.min(100, Math.round((levelProgressXP / levelBracketXP) * 100))

  const winRate = statsData.matches_played > 0 
    ? ((statsData.matches_won / statsData.matches_played) * 100).toFixed(1) + '%' 
    : '0.0%'

  const statCards = [
    { 
      label: 'Total XP Earned', 
      value: `${currentXP.toLocaleString()} XP`, 
      icon: Zap, 
      color: 'text-primary bg-primary/10' 
    },
    { 
      label: 'Arena Win Rate', 
      value: winRate, 
      icon: Swords, 
      color: 'text-amber-500 bg-amber-500/10' 
    },
    { 
      label: 'Active Study Streak', 
      value: `${statsData.current_streak || 0} Days`, 
      icon: Flame, 
      color: 'text-rose-500 bg-rose-500/10' 
    },
    { 
      label: 'Notebooks Mastered', 
      value: `${notebooksCount} Units`, 
      icon: BookOpen, 
      color: 'text-accent bg-accent/10' 
    }
  ]

  const unlockedBadgesCount = badges.filter(b => b.unlocked).length

  return (
    <div className="flex flex-col gap-8 max-w-6xl mx-auto pb-16 font-sans">
      
      {/* 1. Profile Hero Card */}
      <div className="bg-[var(--sage-surface)] p-8 rounded-3xl border border-[var(--sage-border)] relative overflow-hidden shadow-sm">
        <div className="absolute -right-10 -bottom-10 opacity-[0.03] pointer-events-none">
          <Award size={280} />
        </div>
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative z-10">
          
          {/* Avatar */}
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-surface border-2 border-primary/50 flex items-center justify-center text-4xl shadow-xl overflow-hidden">
              {user?.imageUrl ? (
                <img src={user.imageUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span>🎓</span>
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-mono font-extrabold shadow-md">
              LVL {currentLevel}
            </div>
          </div>

          {/* User Bio & Tier */}
          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-2 mb-2">
              <h1 className="text-3xl font-display font-black text-text-primary tracking-tight">
                {user?.fullName || user?.firstName || 'Scholar User'}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-mono font-bold border border-primary/30 w-fit mx-auto md:mx-0">
                <Shield size={13} /> {statsData.rank || 'Novice'} Tier Scholar
              </span>
            </div>
            
            <p className="text-xs text-text-muted mb-4 font-mono">
              {user?.primaryEmailAddress?.emailAddress || 'scholar@sage-edtech.ai'} • Real Database Synchronized
            </p>

            {/* Level Progress Bar */}
            <div className="max-w-md">
              <div className="flex justify-between text-xs font-mono mb-1.5">
                <span className="text-text-muted">Level Progress</span>
                <span className="text-primary font-bold">
                  {levelProgressXP} / {levelBracketXP} XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-surface h-3 rounded-full overflow-hidden border border-border">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="bg-primary h-full rounded-full shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button 
              onClick={fetchProfileData}
              className="p-3 rounded-2xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary border border-border transition-colors cursor-pointer"
              title="Refresh Real Stats"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button 
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
                toast.success('Scholar profile URL copied to clipboard!')
              }}
              className="p-3 rounded-2xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary border border-border transition-colors cursor-pointer"
              title="Share Profile"
            >
              <Share2 size={18} />
            </button>
          </div>

        </div>
      </div>

      {/* 2. Core Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon
          return (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-[var(--sage-surface)] p-5 rounded-2xl border border-[var(--sage-border)] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl ${stat.color} w-fit`}>
                  <Icon size={18} />
                </div>
              </div>
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted block">
                  {stat.label}
                </span>
                <span className="text-2xl font-bold font-display text-text-primary mt-0.5 block">
                  {stat.value}
                </span>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* 3. Real Academic Engagement Heatmap */}
      <div className="bg-[var(--sage-surface)] p-6 md:p-8 rounded-3xl border border-[var(--sage-border)] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Calendar size={20} className="text-primary" />
            <h2 className="text-lg font-bold font-display text-text-primary">
              Annual Academic Engagement Heatmap
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
            <span>Less</span>
            <span className="w-3 h-3 rounded-full border border-border bg-surface inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-primary/40 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-primary/70 inline-block"></span>
            <span className="w-3 h-3 rounded-full bg-primary inline-block"></span>
            <span>More</span>
          </div>
        </div>

        {/* Real Heatmap Grid */}
        <div className="p-4 rounded-2xl bg-surface/50 border border-border/60 overflow-x-auto">
          {heatmapDays.length > 0 ? (
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[650px] justify-between">
              {heatmapDays.map((day) => {
                let bgClass = "border border-border/80 bg-surface/40"
                if (day.intensity === 1) bgClass = "bg-primary/40 border border-primary/50"
                if (day.intensity === 2) bgClass = "bg-primary/70 border border-primary/80"
                if (day.intensity === 3) bgClass = "bg-primary border border-white/20 shadow-[0_0_8px_rgba(99,102,241,0.5)]"

                return (
                  <div
                    key={day.id}
                    title={`${day.date}: ${day.count} real study activities`}
                    className={`w-3.5 h-3.5 rounded-full transition-transform hover:scale-125 cursor-pointer ${bgClass}`}
                  />
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs font-mono text-text-muted">
              Loading real activity calendar...
            </div>
          )}
        </div>
      </div>

      {/* 4. Real Scholar Achievements & Trophies */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Award size={20} className="text-amber-400" />
            <h2 className="text-xl font-bold font-display text-text-primary">
              Scholar Achievements & Trophies
            </h2>
          </div>
          <span className="text-xs font-mono text-text-muted">
            {unlockedBadgesCount} of {badges.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge, idx) => (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
              className={`p-5 rounded-2xl border flex flex-col justify-between transition-all relative overflow-hidden group ${
                badge.unlocked 
                  ? 'bg-[var(--sage-surface)] border-[var(--sage-border)]' 
                  : 'bg-[var(--sage-surface)]/50 border-[var(--sage-border)]/50 opacity-60 grayscale'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border ${
                  badge.unlocked 
                    ? 'bg-primary/20 border-primary/30 text-white shadow-lg shadow-primary/20' 
                    : 'bg-surface border-border text-text-muted'
                }`}>
                  {badge.unlocked ? badge.icon : <Lock size={18} className="text-text-muted" />}
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${
                  badge.unlocked 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-surface text-text-muted border-border'
                }`}>
                  {badge.date}
                </span>
              </div>

              <div>
                <h3 className={`font-bold font-display text-base mb-1 ${
                  badge.unlocked ? 'text-text-primary' : 'text-text-muted'
                }`}>
                  {badge.name}
                </h3>
                <p className="text-xs text-text-muted leading-relaxed font-sans">
                  {badge.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

    </div>
  )
}
