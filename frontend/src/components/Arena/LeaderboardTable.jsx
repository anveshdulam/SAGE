import React, { useState, useEffect } from 'react'
import { useUser } from '@clerk/clerk-react'
import { Trophy, Flame, RefreshCw, UserCheck } from 'lucide-react'
import { motion } from 'framer-motion'

export default function LeaderboardTable() {
  const { user } = useUser()
  const [leaderboard, setLeaderboard] = useState([])
  const [seasonInfo, setSeasonInfo] = useState({ season: 'Season 4 - Arcane Finals', time_remaining: '14d 6h' })
  const [loading, setLoading] = useState(true)

  const fetchLeaderboard = async () => {
    setLoading(true)
    try {
      const clerkId = user?.id || 'current_user'
      const res = await fetch(`/api/arena/leaderboard?clerk_id=${clerkId}`)
      if (res.ok) {
        const data = await res.json()
        setLeaderboard(data.leaderboard || [])
        if (data.season) setSeasonInfo({ season: data.season, time_remaining: data.time_remaining })
      }
    } catch (err) {
      console.error("Failed to load leaderboard", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLeaderboard()
  }, [user?.id])

  const getTierColor = (tier) => {
    switch (tier) {
      case 'Sage': return 'text-amber-400 bg-amber-500/10 border-amber-500/30'
      case 'Grandmaster': return 'text-teal-400 bg-teal-500/10 border-teal-500/30'
      case 'Master': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      case 'Scholar': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      default: return 'text-text-muted bg-surface border-border'
    }
  }

  return (
    <div className="flex flex-col gap-6 font-sans">
      {/* Season Banner */}
      <div className="frosted-card p-6 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-surface to-accent/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-primary/20 text-primary border border-primary/30">
            <Trophy size={28} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold font-display text-text-primary">{seasonInfo.season}</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                REAL DB LIVE
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">Ranked in real time based on active XP and Scholar Arena combat performance.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] font-mono text-text-muted uppercase tracking-wider">Season Ends In</div>
            <div className="text-sm font-mono font-bold text-accent">{seasonInfo.time_remaining}</div>
          </div>
          <button 
            onClick={fetchLeaderboard} 
            className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary border border-border transition-colors cursor-pointer"
            title="Refresh Leaderboard"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="frosted-card rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface/80 border-b border-border text-xs font-mono uppercase tracking-wider text-text-muted">
              <tr>
                <th className="py-3.5 px-4 font-semibold text-center w-16">Rank</th>
                <th className="py-3.5 px-4 font-semibold">Scholar</th>
                <th className="py-3.5 px-4 font-semibold">Tier</th>
                <th className="py-3.5 px-4 font-semibold text-right">XP Points</th>
                <th className="py-3.5 px-4 font-semibold text-center">Wins</th>
                <th className="py-3.5 px-4 font-semibold text-center">Win Rate</th>
                <th className="py-3.5 px-4 font-semibold text-right pr-6">Streak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 font-sans">
              {leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs font-mono text-text-muted">
                    No matches recorded in the database yet. Launch a combat battle in the Arena to take the #1 rank!
                  </td>
                </tr>
              ) : (
                leaderboard.map((scholar, idx) => {
                  const isYou = scholar.is_current_user || scholar.username === (user?.fullName || user?.firstName || 'Scholar User')

                  return (
                    <motion.tr 
                      key={`${scholar.username}-${idx}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className={`transition-colors ${isYou ? 'bg-primary/10 hover:bg-primary/15' : 'hover:bg-surface/50'}`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        {scholar.rank === 1 && <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">🥇</span>}
                        {scholar.rank === 2 && <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300/20 text-slate-300 font-bold border border-slate-300/30">🥈</span>}
                        {scholar.rank === 3 && <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700/20 text-amber-600 font-bold border border-amber-700/30">🥉</span>}
                        {scholar.rank > 3 && <span className="font-mono text-xs text-text-muted font-bold">#{scholar.rank}</span>}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{scholar.avatar}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-text-primary">{scholar.username}</span>
                            {isYou && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary text-white">
                                YOU
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getTierColor(scholar.tier)}`}>
                          {scholar.tier}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-primary">
                        {scholar.xp.toLocaleString()} XP
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-text-muted">
                        {scholar.wins}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-surface text-text-primary text-xs font-mono border border-border">
                          {scholar.win_rate}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right pr-6">
                        <div className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                          <Flame size={12} />
                          {scholar.streak}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
