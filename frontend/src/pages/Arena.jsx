import React, { useState, useEffect, useRef } from 'react'
import { useUser } from '@clerk/clerk-react'
import { 
  Swords, Trophy, Shield, User, CheckCircle2, XCircle, 
  Zap, Skull, Radar, Target, Bot, Users, KeyRound, 
  Flame, Award, ArrowLeft, RefreshCw, Sparkles, Heart,
  Lock, Unlock, TrendingUp, Cpu, Gauge, BrainCircuit
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import LeaderboardTable from '../components/Arena/LeaderboardTable'

// Tiered Roster of AI Opponents from Human-like Beginner to Supreme Apex
export const AI_BOT_ROSTER = [
  { 
    id: 'bot_alex', 
    name: 'Alex (Peer Student)', 
    avatar: '🎒', 
    rank: 'Novice Peer', 
    minLevel: 1, 
    accuracy: 0.50, 
    delay: [5000, 8500], // Human reading & thinking speed
    personality: 'Human Pace',
    description: 'A fellow student who reads questions thoroughly, occasionally hesitating and making standard human mistakes.',
    xpReward: 30,
    difficultyLabel: 'Human Baseline'
  },
  { 
    id: 'bot_elena', 
    name: 'Elena (Honors Scholar)', 
    avatar: '📚', 
    rank: 'Scholar', 
    minLevel: 3, 
    accuracy: 0.66, 
    delay: [3800, 6800], 
    personality: 'Diligent Student',
    description: 'High-performing student with solid recall and steady reaction speed across common concepts.',
    xpReward: 45,
    difficultyLabel: 'Intermediate'
  },
  { 
    id: 'bot_turing', 
    name: 'Dr. Turing AI', 
    avatar: '🧙‍♂️', 
    rank: 'Research Fellow', 
    minLevel: 7, 
    accuracy: 0.78, 
    delay: [2800, 5000], 
    personality: 'Academic AI',
    description: 'Specialized machine learning scholar capable of fast deductions and cross-domain reasoning.',
    xpReward: 70,
    difficultyLabel: 'Advanced'
  },
  { 
    id: 'bot_cortex', 
    name: 'Neural Oracle Cortex', 
    avatar: '⚡', 
    rank: 'Neural Master', 
    minLevel: 12, 
    accuracy: 0.88, 
    delay: [1800, 3600], 
    personality: 'High-Speed Heuristic',
    description: 'Supercharged neural model with sub-second retrieval, high precision, and quick counter-strikes.',
    xpReward: 100,
    difficultyLabel: 'Expert'
  },
  { 
    id: 'bot_singularity', 
    name: 'SAGE Singularity (Apex)', 
    avatar: '👑', 
    rank: 'Apex Singularity', 
    minLevel: 20, 
    accuracy: 0.96, 
    delay: [1200, 2400], 
    personality: 'Apex Overlord',
    description: 'The pinnacle benchmark. Near-instantaneous computation and nearly infallible accuracy.',
    xpReward: 160,
    difficultyLabel: 'Supreme AI'
  }
]

// Dynamic Level-Matched Bot Generator
export const generateAdaptiveBotForLevel = (playerLevel = 1) => {
  const lvl = Math.max(1, playerLevel);
  // Level 1 starts with real human baseline (~50% accuracy, 5.0s-8.5s reading speed)
  // Scales smoothly up to ~95% accuracy and 1.4s-2.8s speed at level 25+
  const accuracy = Math.min(0.95, 0.50 + (lvl - 1) * 0.022);
  const minDelay = Math.max(1400, Math.round(5200 - (lvl - 1) * 160));
  const maxDelay = Math.max(2600, Math.round(8500 - (lvl - 1) * 250));
  
  let avatar = '🎒';
  let rankName = 'Novice Peer';
  if (lvl >= 3) { avatar = '📚'; rankName = 'Honors Scholar'; }
  if (lvl >= 7) { avatar = '🧙‍♂️'; rankName = 'Research Fellow'; }
  if (lvl >= 12) { avatar = '⚡'; rankName = 'Neural Master'; }
  if (lvl >= 20) { avatar = '👑'; rankName = 'Apex Singularity'; }

  return {
    id: `adaptive_bot_lvl_${lvl}`,
    name: `Adaptive AI (LVL ${lvl})`,
    avatar,
    rank: rankName,
    minLevel: lvl,
    accuracy: parseFloat(accuracy.toFixed(2)),
    delay: [minDelay, maxDelay],
    personality: lvl <= 2 ? 'Human Baseline (Level 1 Synced)' : `Adaptive LVL ${lvl}`,
    description: lvl <= 2 
      ? 'Calibrated to human starting speed and error rate. Reads at normal reading pace and can make mistakes.'
      : `Dynamically calibrated to your exact player level (LVL ${lvl}). Scales speed and accuracy with your growth.`,
    xpReward: Math.round(25 + lvl * 5),
    difficultyLabel: `Level ${lvl} Matched`,
    isAdaptive: true
  };
};

const FALLBACK_QUESTIONS = [
  {
    id: "q1",
    question: "What is the primary function of the myelin sheath around neuronal axons?",
    options: {
      A: "Produce neurotransmitters",
      B: "Accelerate electrical impulse transmission",
      C: "Store metabolic energy reserves",
      D: "Form synapses with dendritic spines"
    },
    correct_answer: "B"
  },
  {
    id: "q2",
    question: "Which algorithm is optimal for finding the single-source shortest path in a graph with non-negative edge weights?",
    options: {
      A: "Dijkstra's Algorithm",
      B: "Bellman-Ford Algorithm",
      C: "Floyd-Warshall Algorithm",
      D: "Breadth-First Search"
    },
    correct_answer: "A"
  },
  {
    id: "q3",
    question: "In React 18+, which hook is used to optimize performance by deferring non-urgent state updates?",
    options: {
      A: "useDeferredValue",
      B: "useMemo",
      C: "useImperativeHandle",
      D: "useLayoutEffect"
    },
    correct_answer: "A"
  },
  {
    id: "q4",
    question: "What thermodynamic law establishes that entropy in an isolated system never decreases?",
    options: {
      A: "Zeroth Law of Thermodynamics",
      B: "First Law of Thermodynamics",
      C: "Second Law of Thermodynamics",
      D: "Third Law of Thermodynamics"
    },
    correct_answer: "C"
  },
  {
    id: "q5",
    question: "Which HTTP status code signifies that a request cannot be processed due to a client-side conflict (e.g., edit collision)?",
    options: {
      A: "400 Bad Request",
      B: "403 Forbidden",
      C: "409 Conflict",
      D: "422 Unprocessable Entity"
    },
    correct_answer: "C"
  }
]

export default function Arena() {
  const { user } = useUser()
  const [activeTab, setActiveTab] = useState('ai_duel') // 'ai_duel', 'pvp_queue', 'custom_room', 'leaderboard'
  const [matchState, setMatchState] = useState('lobby') // 'lobby', 'matchmaking', 'match_found', 'playing', 'resolved'
  const [matchMode, setMatchMode] = useState('ai') // 'ai' or 'pvp'
  
  // Player Analytics & Level
  const [userAnalytics, setUserAnalytics] = useState(null)
  const [loadingUserStats, setLoadingUserStats] = useState(true)

  // Opponent Details
  const [opponentInfo, setOpponentInfo] = useState(AI_BOT_ROSTER[0])
  const [aiStatusMessage, setAiStatusMessage] = useState(null)
  const [roomCodeInput, setRoomCodeInput] = useState('')
  const [myRoomCode, setMyRoomCode] = useState(null)
  
  // Game Session Data
  const [questions, setQuestions] = useState(FALLBACK_QUESTIONS)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [matchId, setMatchId] = useState(null)
  const [selectedDomain, setSelectedDomain] = useState('Data Structures & Algorithms')
  const [timer, setTimer] = useState(30)
  
  // Health System
  const MAX_HP = 5
  const [userHP, setUserHP] = useState(MAX_HP)
  const [enemyHP, setEnemyHP] = useState(MAX_HP)
  const [selectedOption, setSelectedOption] = useState(null)
  const [streak, setStreak] = useState(0)
  const [floatingNotice, setFloatingNotice] = useState(null)
  const [isShaking, setIsShaking] = useState(false)
  const [flashColor, setFlashColor] = useState(null)
  const [finalResult, setFinalResult] = useState(null)

  const wsRef = useRef(null)
  const timerRef = useRef(null)
  const aiTurnRef = useRef(null)

  // Fetch Player Profile & Level Stats
  const fetchUserStats = async () => {
    try {
      const clerkId = user?.id || 'current_user'
      const res = await fetch(`/api/progress/analytics/${clerkId}`)
      if (res.ok) {
        const data = await res.json()
        setUserAnalytics(data)
      }
    } catch (err) {
      console.warn("Could not load user analytics for arena", err)
    } finally {
      setLoadingUserStats(false)
    }
  }

  useEffect(() => {
    fetchUserStats()
  }, [user?.id])

  // Calculated Player Level
  const userXP = userAnalytics?.stats?.xp_points || 0
  const userLevel = Math.max(1, Math.floor(userXP / 250) + 1)
  const nextLevelXP = userLevel * 250
  const prevLevelXP = (userLevel - 1) * 250
  const levelProgressXP = userXP - prevLevelXP
  const levelProgressPercent = Math.min(100, Math.round((levelProgressXP / 250) * 100))

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close()
      if (timerRef.current) clearInterval(timerRef.current)
      if (aiTurnRef.current) clearTimeout(aiTurnRef.current)
    }
  }, [])

  // Timer Countdown during play
  useEffect(() => {
    if (matchState === 'playing') {
      setTimer(30)
      timerRef.current = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            handleTimeOut()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [matchState, currentIndex])

  const handleTimeOut = () => {
    if (selectedOption) return
    triggerCombatNotice('TIME OUT! -1 HP', 'damage')
    setUserHP(prev => {
      const next = Math.max(0, prev - 1)
      if (next === 0) finishMatch(false)
      return next
    })
    advanceNextQuestion()
  }

  // --- 1. START AI DUEL ---
  const startAiDuel = (bot) => {
    setMatchMode('ai')
    setOpponentInfo(bot)
    setMatchState('match_found')
    setUserHP(MAX_HP)
    setEnemyHP(MAX_HP)
    setCurrentIndex(0)
    setStreak(0)
    setSelectedOption(null)
    setFinalResult(null)
    setQuestions(FALLBACK_QUESTIONS)
    setAiStatusMessage(null)

    setTimeout(() => {
      setMatchState('playing')
      scheduleAiMove(bot, 0)
    }, 1600)
  }

  const scheduleAiMove = (bot, qIndex) => {
    if (aiTurnRef.current) clearTimeout(aiTurnRef.current)
    const currentQ = questions[qIndex] || FALLBACK_QUESTIONS[qIndex]
    if (!currentQ) return

    const [minD, maxD] = bot.delay || [4000, 7000]
    const randomDelay = Math.floor(Math.random() * (maxD - minD)) + minD

    // Realistic human vs AI thinking status
    const isHumanPace = (bot.minLevel || 1) <= 2 || (bot.personality && bot.personality.includes('Human'))
    const opponentShortName = bot.name.split(' ')[0]
    
    setAiStatusMessage(
      isHumanPace 
        ? `${opponentShortName} is reading the question...` 
        : `${opponentShortName} is computing neural heuristics...`
    )

    aiTurnRef.current = setTimeout(() => {
      const isCorrect = Math.random() < bot.accuracy
      setAiStatusMessage(null)

      if (isCorrect) {
        triggerCombatNotice(
          isHumanPace 
            ? `${opponentShortName} locked in correct answer! (-1 HP)` 
            : `${bot.name} dealt 1 DMG!`, 
          'damage'
        )
        setUserHP(prev => {
          const next = Math.max(0, prev - 1)
          if (next === 0) finishMatch(false)
          return next
        })
      } else {
        triggerCombatNotice(
          isHumanPace 
            ? `${opponentShortName} hesitated and missed! (0 DMG)` 
            : `${bot.name} missed!`, 
          'info'
        )
      }
    }, randomDelay)
  }

  // --- 2. START PVP MATCHMAKING ---
  const startPvpMatchmaking = () => {
    setMatchMode('pvp')
    setMatchState('matchmaking')
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/arena/ws/${user?.id || 'guest_' + Math.floor(Math.random() * 1000)}`

    try {
      wsRef.current = new WebSocket(wsUrl)

      wsRef.current.onopen = () => {
        wsRef.current.send(JSON.stringify({ type: 'join_queue', domain: selectedDomain }))
      }

      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'match_found') {
          setMatchId(data.match_id)
          setOpponentInfo({
            name: data.opponent.length > 15 ? data.opponent.slice(0, 12) + '...' : data.opponent,
            avatar: '⚔️',
            rank: data.opponent_rank || 'Challenger'
          })
          if (data.questions && data.questions.length > 0) {
            setQuestions(data.questions)
          }
          setMatchState('match_found')
          setTimeout(() => {
            setMatchState('playing')
            setUserHP(MAX_HP)
            setEnemyHP(MAX_HP)
            setCurrentIndex(0)
            setStreak(0)
          }, 2000)
        } else if (data.type === 'state_update') {
          setUserHP(data.my_hp)
          setEnemyHP(data.enemy_hp)
          if (data.my_hp === 0) finishMatch(false)
          if (data.enemy_hp === 0) finishMatch(true)
        }
      }

      wsRef.current.onerror = () => {
        toast.error("Connecting to Level-Matched AI Challenger fallback...")
        startAiDuel(generateAdaptiveBotForLevel(userLevel))
      }

      

    } catch (err) {
      console.error(err)
      startAiDuel(generateAdaptiveBotForLevel(userLevel))
    }
  }

  // --- 3. CREATE / JOIN CUSTOM ROOM ---
  const createCustomRoom = () => {
    setMatchMode('pvp')
    setMatchState('matchmaking')
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/arena/ws/${user?.id || 'host_' + Math.floor(Math.random() * 1000)}`

    wsRef.current = new WebSocket(wsUrl)
    wsRef.current.onopen = () => {
      wsRef.current.send(JSON.stringify({ type: 'create_room', domain: selectedDomain }))
    }

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'room_created') {
        setMyRoomCode(data.room_code)
      } else if (data.type === 'match_found') {
        setMatchId(data.match_id)
        setOpponentInfo({ name: 'Challenger Friend', avatar: '🎮', rank: 'Dueling Partner' })
        if (data.questions) setQuestions(data.questions)
        setMatchState('match_found')
        setTimeout(() => {
          setMatchState('playing')
          setUserHP(MAX_HP)
          setEnemyHP(MAX_HP)
          setCurrentIndex(0)
        }, 1500)
      }
    }
  }

  const joinCustomRoom = () => {
    if (!roomCodeInput.trim()) {
      toast.error("Please enter a valid 6-character room code")
      return
    }
    setMatchMode('pvp')
    setMatchState('matchmaking')
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/arena/ws/${user?.id || 'guest_' + Math.floor(Math.random() * 1000)}`

    wsRef.current = new WebSocket(wsUrl)
    wsRef.current.onopen = () => {
      wsRef.current.send(JSON.stringify({ type: 'join_room', room_code: roomCodeInput.trim(), domain: selectedDomain }))
    }

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'match_found') {
        setMatchId(data.match_id)
        setOpponentInfo({ name: 'Room Host', avatar: '👑', rank: 'Room Master' })
        if (data.questions) setQuestions(data.questions)
        setMatchState('match_found')
        setTimeout(() => {
          setMatchState('playing')
          setUserHP(MAX_HP)
          setEnemyHP(MAX_HP)
          setCurrentIndex(0)
        }, 1500)
      } else if (data.type === 'error') {
        toast.error(data.message || "Failed to join room")
        setMatchState('lobby')
      }
    }
  }

  // --- 4. COMBAT MECHANICS ---
  const triggerCombatNotice = (text, type = 'hit') => {
    setFloatingNotice({ text, type })
    if (type === 'damage') {
      setFlashColor('rgba(239, 68, 68, 0.25)')
      setIsShaking(true)
      setTimeout(() => setIsShaking(false), 400)
    } else if (type === 'hit') {
      setFlashColor('rgba(16, 185, 129, 0.25)')
    }
    setTimeout(() => {
      setFlashColor(null)
      setFloatingNotice(null)
    }, 1200)
  }

  const handleAnswer = (optionKey) => {
    if (selectedOption !== null) return
    setSelectedOption(optionKey)

    const currentQ = questions[currentIndex] || FALLBACK_QUESTIONS[currentIndex]
    const isCorrect = optionKey === currentQ.correct_answer

    if (matchMode === 'pvp' && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'answer_submitted',
        match_id: matchId,
        is_correct: isCorrect
      }))
    }

    if (isCorrect) {
      const nextStreak = streak + 1
      setStreak(nextStreak)
      triggerCombatNotice(nextStreak > 1 ? `COMBO x${nextStreak}! -1 HP` : 'HIT! -1 HP', 'hit')
      
      setEnemyHP(prev => {
        const next = Math.max(0, prev - 1)
        if (next === 0) finishMatch(true)
        return next
      })
    } else {
      setStreak(0)
      triggerCombatNotice('WRONG ANSWER! -1 HP', 'damage')
      setUserHP(prev => {
        const next = Math.max(0, prev - 1)
        if (next === 0) finishMatch(false)
        return next
      })
    }

    setTimeout(() => {
      advanceNextQuestion()
    }, 1000)
  }

  const advanceNextQuestion = () => {
    setSelectedOption(null)
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(prev => prev + 1)
      if (matchMode === 'ai') {
        scheduleAiMove(opponentInfo, currentIndex + 1)
      }
    } else {
      // Out of questions -> evaluate by HP
      finishMatch(userHP >= enemyHP)
    }
  }

  const finishMatch = async (didWin) => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (aiTurnRef.current) clearTimeout(aiTurnRef.current)
    setMatchState('resolved')

    const baseReward = opponentInfo.xpReward || 50

    try {
      const res = await fetch(`/api/arena/resolve/${user?.id || 'guest'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          score: didWin ? 5 : 1,
          total: 5,
          opponent_type: matchMode
        })
      })
      if (res.ok) {
        const data = await res.json()
        const xpEarned = didWin ? baseReward : -10
        setFinalResult({
          won: didWin,
          xpChange: data.xp_change !== undefined ? data.xp_change : xpEarned,
          newXp: data.new_xp || (userXP + (didWin ? baseReward : -10)),
          newRank: data.new_rank || 'Scholar'
        })
      } else {
        setFinalResult({ 
          won: didWin, 
          xpChange: didWin ? baseReward : -10, 
          newXp: userXP + (didWin ? baseReward : -10), 
          newRank: userLevel > 5 ? 'Master' : 'Scholar' 
        })
      }
    } catch (err) {
      setFinalResult({ 
        won: didWin, 
        xpChange: didWin ? baseReward : -10, 
        newXp: userXP + (didWin ? baseReward : -10), 
        newRank: userLevel > 5 ? 'Master' : 'Scholar' 
      })
    } finally {
      fetchUserStats()
    }
  }

  const resetToLobby = () => {
    if (wsRef.current) wsRef.current.close()
    if (timerRef.current) clearInterval(timerRef.current)
    if (aiTurnRef.current) clearTimeout(aiTurnRef.current)
    setMatchState('lobby')
    setMyRoomCode(null)
    setRoomCodeInput('')
    setFinalResult(null)
    setSelectedOption(null)
    setAiStatusMessage(null)
  }

  return (
    <div className={`flex flex-col gap-6 max-w-6xl mx-auto pb-16 font-sans transition-colors duration-200 ${isShaking ? 'animate-shake' : ''}`}>
      
      {/* Screen Damage / Hit Flash Overlay */}
      {flashColor && (
        <div 
          className="fixed inset-0 pointer-events-none z-50 transition-opacity duration-300"
          style={{ backgroundColor: flashColor }}
        />
      )}

      {/* --- 1. LOBBY VIEW --- */}
      {matchState === 'lobby' && (
        <div className="flex flex-col gap-8 animate-fade-in">
          
          {/* Arena Hero Header with User Level Card */}
          <div className="frosted-card p-8 rounded-3xl border border-primary/30 relative overflow-hidden bg-gradient-to-br from-surface via-surface to-primary/10">
            <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
              <Swords size={280} />
            </div>
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-primary text-xs font-mono font-bold mb-3 border border-primary/30">
                  <Zap size={14} /> ARENA BATTLEGROUND V4.5
                </div>
                <h1 className="text-4xl font-display font-black text-text-primary tracking-tight mb-2">
                  Scholar Combat Arena
                </h1>
                <p className="text-text-muted text-sm leading-relaxed">
                  Duel adaptive AI opponents that scale with your level, challenge classmates in real-time rooms, and climb the Global Leaderboard.
                </p>
              </div>

              {/* Player Level & Combat Profile Badge */}
              <div className="p-4 rounded-2xl bg-surface/80 border border-primary/30 backdrop-blur-md flex flex-col gap-2.5 min-w-[240px] shadow-lg shadow-primary/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🎓</span>
                    <div>
                      <div className="text-xs font-bold text-text-primary">{user?.firstName || 'Scholar'}</div>
                      <div className="text-[10px] text-text-muted">Rank: {userAnalytics?.stats?.rank || 'Novice'}</div>
                    </div>
                  </div>
                  <div className="px-2.5 py-0.5 rounded-full bg-primary text-white text-[11px] font-mono font-extrabold shadow-sm">
                    LVL {userLevel}
                  </div>
                </div>

                {/* Level Progress Bar */}
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-text-muted mb-1">
                    <span>Level Progress</span>
                    <span>{levelProgressXP} / 250 XP</span>
                  </div>
                  <div className="w-full bg-surface-hover h-2 rounded-full overflow-hidden border border-border">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${levelProgressPercent}%` }}
                      transition={{ duration: 0.8 }}
                      className="bg-primary h-full rounded-full"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] border-t border-border/50 text-text-muted font-mono">
                  <span>Matches Won: <strong className="text-text-primary">{userAnalytics?.stats?.matches_won || 0}</strong></span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <Flame size={12} /> {userAnalytics?.stats?.current_streak || 0} Streak
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Lobby Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-surface/60 border border-border">
            {[
              { id: 'ai_duel', label: 'Instant AI Duel', icon: Bot },
              { id: 'pvp_queue', label: 'Ranked Matchmaking', icon: Swords },
              { id: 'custom_room', label: 'Friend Room Duel', icon: KeyRound },
              { id: 'leaderboard', label: 'Global Leaderboard', icon: Trophy }
            ].map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                      : 'text-text-muted hover:text-text-primary hover:bg-surface'
                  }`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* TAB 1: AI DUEL MODES (LEVEL-SCALED) */}
          {activeTab === 'ai_duel' && (
            <div className="flex flex-col gap-6">
              
              {/* Featured: Level-Synced Adaptive AI Duel */}
              {(() => {
                const levelBot = generateAdaptiveBotForLevel(userLevel)
                return (
                  <div className="frosted-card p-6 rounded-3xl border-2 border-primary/40 bg-gradient-to-r from-primary/10 via-surface to-surface flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-primary/5">
                    <div className="flex items-center gap-5">
                      <div className="w-16 h-16 rounded-2xl bg-primary/20 border border-primary/30 flex items-center justify-center text-3xl shadow-inner">
                        {levelBot.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary text-white">
                            LEVEL {userLevel} SYNCED
                          </span>
                          <span className="text-xs text-text-muted font-mono flex items-center gap-1">
                            <Gauge size={13} className="text-primary" /> Dynamic Scaling
                          </span>
                        </div>
                        <h2 className="text-2xl font-bold font-display text-text-primary mb-1">
                          {levelBot.name}
                        </h2>
                        <p className="text-xs text-text-muted max-w-lg">
                          {levelBot.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                      <div className="text-center sm:text-right">
                        <div className="text-[11px] text-text-muted font-mono">Calibrated Accuracy</div>
                        <div className="text-sm font-bold font-mono text-text-primary">
                          {Math.round(levelBot.accuracy * 100)}% • {(levelBot.delay[0]/1000).toFixed(1)}s - {(levelBot.delay[1]/1000).toFixed(1)}s
                        </div>
                      </div>
                      <button
                        onClick={() => startAiDuel(levelBot)}
                        className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                      >
                        <Zap size={16} />
                        <span>Duel Level {userLevel} AI</span>
                      </button>
                    </div>
                  </div>
                )
              })()}

              {/* Tiered Opponent Ladder Header */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <h3 className="text-lg font-bold font-display text-text-primary">AI Opponent Tier Ladder</h3>
                  <p className="text-xs text-text-muted">Start at human baseline and unlock grandmaster neural models as you level up.</p>
                </div>
              </div>

              {/* Bot Ladder Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {AI_BOT_ROSTER.map(bot => {
                  const isUnlocked = userLevel >= bot.minLevel
                  const isHumanLevel = bot.minLevel === 1

                  return (
                    <motion.div
                      key={bot.id}
                      whileHover={{ scale: 1.02, translateY: -4 }}
                      className={`frosted-card p-6 rounded-2xl border flex flex-col justify-between transition-all group relative overflow-hidden ${
                        isUnlocked 
                          ? 'border-border hover:border-primary/50' 
                          : 'border-border/40 opacity-80'
                      }`}
                    >
                      {/* Top Bar */}
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-4xl p-3 rounded-2xl bg-surface border border-border inline-block group-hover:scale-110 transition-transform">
                            {bot.avatar}
                          </span>
                          
                          <div className="flex items-center gap-1.5">
                            {isHumanLevel && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                👤 Human Baseline
                              </span>
                            )}
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                              isUnlocked 
                                ? 'bg-primary/10 text-primary border-primary/20' 
                                : 'bg-surface text-text-muted border-border'
                            }`}>
                              LVL {bot.minLevel}+
                            </span>
                          </div>
                        </div>

                        <h3 className="text-xl font-bold font-display text-text-primary mb-1">{bot.name}</h3>
                        <div className="inline-block text-[11px] font-mono text-primary mb-2">
                          {bot.rank} • {bot.difficultyLabel}
                        </div>
                        <p className="text-xs text-text-muted mb-4 leading-relaxed">
                          {bot.description}
                        </p>

                        <div className="p-3 rounded-xl bg-surface border border-border/60 flex items-center justify-between text-xs font-mono text-text-muted mb-5">
                          <span>Accuracy: <strong className="text-text-primary">{Math.round(bot.accuracy * 100)}%</strong></span>
                          <span>Speed: <strong className="text-text-primary">{(bot.delay[0]/1000).toFixed(1)}s - {(bot.delay[1]/1000).toFixed(1)}s</strong></span>
                        </div>
                      </div>

                      {/* Duel Action Button */}
                      <button
                        onClick={() => startAiDuel(bot)}
                        className={`w-full py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isUnlocked 
                            ? 'bg-primary hover:bg-primary-hover text-white shadow-md shadow-primary/20' 
                            : 'bg-surface hover:bg-surface-hover text-text-primary border border-border'
                        }`}
                      >
                        {isUnlocked ? (
                          <>
                            <Swords size={16} />
                            <span>Duel {bot.name.split(' ')[0]} (+{bot.xpReward} XP)</span>
                          </>
                        ) : (
                          <>
                            <Lock size={14} className="text-amber-400" />
                            <span>Challenge Early (+{bot.xpReward} XP)</span>
                          </>
                        )}
                      </button>
                    </motion.div>
                  )
                })}
              </div>

            </div>
          )}

          {/* TAB 2: RANKED PVP MATCHMAKING */}
          {activeTab === 'pvp_queue' && (
            <div className="frosted-card p-10 rounded-3xl border border-border flex flex-col items-center text-center max-w-xl mx-auto w-full">
              <div className="p-5 rounded-3xl bg-primary/10 text-primary mb-5 border border-primary/20 animate-pulse">
                <Radar size={48} />
              </div>
              <h2 className="text-2xl font-bold font-display text-text-primary mb-2">Live Ranked Matchmaking</h2>
              <p className="text-sm text-text-muted max-w-md mb-8">
                Queue into the global pool to face an active online scholar. If no opponent matches within 5 seconds, an adaptive Level {userLevel} AI will enter the ring.
              </p>
              
              <div className="w-full max-w-sm text-left mb-6">
                <label className="block text-[11px] font-mono text-text-muted mb-2 uppercase tracking-widest">Select Domain / Subject</label>
                <select 
                  value={selectedDomain} 
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary appearance-none cursor-pointer"
                >
                  <option value="Data Structures & Algorithms">Data Structures & Algorithms</option>
                  <option value="Object-Oriented Programming (C++)">Object-Oriented Programming (C++)</option>
                  <option value="Database Management Systems">Database Management Systems</option>
                  <option value="Calculus & Mathematics">Calculus & Mathematics</option>
                  <option value="Engineering Physics">Engineering Physics</option>
                </select>
              </div>
<button
                onClick={startPvpMatchmaking}
                className="px-8 py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white font-black text-sm shadow-xl shadow-primary/30 transition-all flex items-center gap-3 cursor-pointer"
              >
                <Zap size={18} />
                <span>Find Match Now</span>
              </button>
            </div>
          )}

          {/* TAB 3: CUSTOM FRIEND ROOM */}
          {activeTab === 'custom_room' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto w-full">
              {/* Create Room */}
              <div className="frosted-card p-8 rounded-3xl border border-border flex flex-col justify-between">
                <div>
                  <div className="p-3 rounded-2xl bg-accent/10 text-accent mb-4 inline-block border border-accent/20">
                    <KeyRound size={28} />
                  </div>
                  <h3 className="text-xl font-bold font-display text-text-primary mb-2">Host Private Match</h3>
                  <p className="text-xs text-text-muted mb-6">
                    Create a private duel room and share your 6-character room code with a classmate or friend.
                  </p>
                </div>
                
              <div className="w-full max-w-sm text-left mb-6 mt-4">
                <label className="block text-[11px] font-mono text-text-muted mb-2 uppercase tracking-widest">Select Domain / Subject</label>
                <select 
                  value={selectedDomain} 
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-text-primary focus:outline-none focus:border-primary appearance-none cursor-pointer"
                >
                  <option value="Data Structures & Algorithms">Data Structures & Algorithms</option>
                  <option value="Object-Oriented Programming (C++)">Object-Oriented Programming (C++)</option>
                  <option value="Database Management Systems">Database Management Systems</option>
                  <option value="Calculus & Mathematics">Calculus & Mathematics</option>
                  <option value="Engineering Physics">Engineering Physics</option>
                </select>
              </div>
<button
                  onClick={createCustomRoom}
                  className="w-full py-3.5 rounded-xl bg-accent hover:bg-accent/90 text-white font-bold text-xs shadow-lg shadow-accent/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles size={16} />
                  <span>Generate Room Code</span>
                </button>
              </div>

              {/* Join Room */}
              <div className="frosted-card p-8 rounded-3xl border border-border flex flex-col justify-between">
                <div>
                  <div className="p-3 rounded-2xl bg-primary/10 text-primary mb-4 inline-block border border-primary/20">
                    <Users size={28} />
                  </div>
                  <h3 className="text-xl font-bold font-display text-text-primary mb-2">Join Friend's Room</h3>
                  <p className="text-xs text-text-muted mb-4">
                    Enter the 6-character room code provided by your peer to enter their arena.
                  </p>
                  <input
                    type="text"
                    placeholder="e.g. SAGE88"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-center text-lg font-mono font-bold tracking-widest text-text-primary focus:outline-none focus:border-primary mb-6"
                  />
                </div>
                <button
                  onClick={joinCustomRoom}
                  className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-lg shadow-primary/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Swords size={16} />
                  <span>Enter Room</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <LeaderboardTable />
          )}

        </div>
      )}

      {/* --- 2. MATCHMAKING / WAITING SCREEN --- */}
      {matchState === 'matchmaking' && (
        <div className="frosted-card p-12 rounded-3xl border border-primary/30 max-w-lg mx-auto w-full text-center flex flex-col items-center animate-fade-in">
          <div className="p-6 rounded-full bg-primary/10 text-primary mb-6 border border-primary/30 animate-pulse">
            <Radar size={56} />
          </div>

          {myRoomCode ? (
            <>
              <h2 className="text-2xl font-bold font-display text-text-primary mb-2">Room Created!</h2>
              <p className="text-xs text-text-muted mb-4">Share this code with your opponent:</p>
              <div className="px-6 py-3 rounded-2xl bg-surface border border-primary text-3xl font-mono font-extrabold text-primary tracking-widest mb-6">
                {myRoomCode}
              </div>
              <p className="text-xs text-text-muted animate-pulse">Waiting for challenger to join...</p>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold font-display text-text-primary mb-2">Scanning for Opponents...</h2>
              <p className="text-xs text-text-muted mb-6">Connecting you to an online challenger or Level {userLevel} AI master.</p>
            </>
          )}

          <button
            onClick={resetToLobby}
            className="mt-8 px-6 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-text-primary border border-border text-xs font-medium transition-colors cursor-pointer"
          >
            Cancel Matchmaking
          </button>
        </div>
      )}

      {/* --- 3. MATCH FOUND TRANSITION --- */}
      {matchState === 'match_found' && (
        <div className="frosted-card p-12 rounded-3xl border border-primary/50 max-w-2xl mx-auto w-full text-center animate-fade-in">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-primary mb-4">
            MATCH IDENTIFIED • PREPARING ARENA
          </div>

          <div className="flex items-center justify-around my-8">
            <div className="flex flex-col items-center gap-2">
              <span className="text-5xl">🎓</span>
              <span className="font-bold font-display text-text-primary">{user?.firstName || 'You'}</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/20 text-primary">LVL {userLevel} Scholar</span>
            </div>

            <div className="text-3xl font-black font-display text-primary animate-bounce">VS</div>

            <div className="flex flex-col items-center gap-2">
              <span className="text-5xl">{opponentInfo.avatar}</span>
              <span className="font-bold font-display text-text-primary">{opponentInfo.name}</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-surface text-text-muted border border-border">
                {opponentInfo.rank || `LVL ${opponentInfo.minLevel || 1}`}
              </span>
            </div>
          </div>

          <div className="w-full bg-surface h-2 rounded-full overflow-hidden border border-border">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
              className="bg-primary h-full"
            />
          </div>
        </div>
      )}

      {/* --- 4. ACTIVE COMBAT ARENA --- */}
      {matchState === 'playing' && (
        <div className="flex flex-col gap-6 animate-fade-in relative">
          
          {/* Floating Combat Notice */}
          <AnimatePresence>
            {floatingNotice && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.8 }}
                className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-2.5 rounded-full font-mono font-extrabold text-sm shadow-2xl backdrop-blur-md border ${
                  floatingNotice.type === 'hit' 
                    ? 'bg-emerald-500/90 text-white border-emerald-400' 
                    : floatingNotice.type === 'damage'
                    ? 'bg-hp-low/90 text-white border-red-400'
                    : 'bg-surface/90 text-text-primary border-border'
                }`}
              >
                {floatingNotice.text}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Combat HUD Header */}
          <div className="frosted-card p-5 rounded-2xl border border-border flex flex-col gap-4">
            
            {/* Players HP Bars */}
            <div className="grid grid-cols-2 gap-6 items-center">
              
              {/* Player Side */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎓</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-text-primary">{user?.firstName || 'You'}</span>
                      <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-primary/20 text-primary">
                        LVL {userLevel}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {Array.from({ length: MAX_HP }).map((_, i) => (
                      <Heart 
                        key={i} 
                        size={16} 
                        className={i < userHP ? 'text-hp-full fill-hp-full' : 'text-text-muted/30'} 
                      />
                    ))}
                  </div>
                </div>
                {/* Health Gauge */}
                <div className="w-full bg-surface h-2.5 rounded-full overflow-hidden border border-border">
                  <motion.div 
                    animate={{ width: `${(userHP / MAX_HP) * 100}%` }}
                    className="bg-hp-full h-full transition-all duration-300"
                  />
                </div>
              </div>

              {/* Opponent Side */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {Array.from({ length: MAX_HP }).map((_, i) => (
                      <Heart 
                        key={i} 
                        size={16} 
                        className={i < enemyHP ? 'text-hp-low fill-hp-low' : 'text-text-muted/30'} 
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <span className="font-bold text-sm text-text-primary">{opponentInfo.name}</span>
                      <div className="text-[10px] font-mono text-text-muted">{opponentInfo.personality || opponentInfo.rank}</div>
                    </div>
                    <span className="text-xl">{opponentInfo.avatar}</span>
                  </div>
                </div>
                {/* Enemy Health Gauge */}
                <div className="w-full bg-surface h-2.5 rounded-full overflow-hidden border border-border">
                  <motion.div 
                    animate={{ width: `${(enemyHP / MAX_HP) * 100}%` }}
                    className="bg-hp-low h-full transition-all duration-300"
                  />
                </div>
              </div>

            </div>

            {/* AI Live Thinking Indicator Banner */}
            {aiStatusMessage && matchMode === 'ai' && (
              <div className="flex items-center justify-center gap-2 py-1 px-3 rounded-lg bg-surface border border-border/80 text-[11px] font-mono text-text-muted animate-pulse">
                <BrainCircuit size={13} className="text-primary" />
                <span>{aiStatusMessage}</span>
              </div>
            )}

            {/* Blitz Countdown Bar */}
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/50">
              <div className="text-xs font-mono text-text-muted">
                Question {currentIndex + 1} of {questions.length}
              </div>
              
              <div className="flex-1 max-w-xs flex items-center gap-2">
                <div className="flex-1 bg-surface h-2 rounded-full overflow-hidden border border-border">
                  <motion.div 
                    animate={{ width: `${(timer / 15) * 100}%` }}
                    className={`h-full transition-all duration-1000 ${
                      timer <= 5 ? 'bg-hp-low' : timer <= 9 ? 'bg-amber-400' : 'bg-primary'
                    }`}
                  />
                </div>
                <span className={`font-mono text-xs font-bold w-6 text-right ${timer <= 5 ? 'text-hp-low animate-pulse' : 'text-text-primary'}`}>
                  {timer}s
                </span>
              </div>

              {streak > 1 && (
                <div className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                  <Flame size={12} /> {streak} Streak
                </div>
              )}
            </div>

          </div>

          {/* Question Card */}
          {questions[currentIndex] && (
            <div className="frosted-card p-8 rounded-3xl border border-border flex flex-col gap-6">
              <div className="text-lg font-bold font-display text-text-primary leading-relaxed">
                {questions[currentIndex].question}
              </div>

              {/* Options Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(questions[currentIndex].options).map(([key, value]) => {
                  const isSelected = selectedOption === key
                  const isCorrect = key === questions[currentIndex].correct_answer
                  
                  let optionClass = "bg-surface hover:bg-surface-hover border-border text-text-primary hover:border-primary/40"
                  if (selectedOption !== null) {
                    if (isSelected) {
                      optionClass = isCorrect ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "bg-hp-low/20 border-hp-low text-hp-low"
                    } else if (isCorrect) {
                      optionClass = "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                    } else {
                      optionClass = "opacity-40 border-border"
                    }
                  }

                  return (
                    <motion.button
                      key={key}
                      whileHover={selectedOption === null ? { scale: 1.01 } : {}}
                      whileTap={selectedOption === null ? { scale: 0.99 } : {}}
                      onClick={() => handleAnswer(key)}
                      disabled={selectedOption !== null}
                      className={`p-5 rounded-2xl border text-left font-sans text-sm font-medium transition-all flex items-start gap-3 cursor-pointer ${optionClass}`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-surface-hover flex items-center justify-center font-mono font-bold text-xs shrink-0 border border-border">
                        {key}
                      </span>
                      <span className="flex-1 mt-0.5">{value}</span>
                    </motion.button>
                  )
                })}
              </div>
            </div>
          )}

        </div>
      )}

      {/* --- 5. RESOLVED / BATTLE SUMMARY --- */}
      {matchState === 'resolved' && finalResult && (
        <div className="frosted-card p-10 rounded-3xl border border-primary/40 max-w-xl mx-auto w-full text-center flex flex-col items-center animate-fade-in">
          
          <div className="text-6xl mb-4 animate-bounce">
            {finalResult.won ? '🏆' : '💀'}
          </div>

          <h2 className="text-3xl font-display font-black text-text-primary mb-1">
            {finalResult.won ? 'VICTORY ACHIEVED!' : 'DEFEAT'}
          </h2>
          <p className="text-xs text-text-muted mb-6">
            {finalResult.won 
              ? `Defeated ${opponentInfo.name} in academic combat.` 
              : `Outmatched by ${opponentInfo.name}. Level up your knowledge and challenge again!`
            }
          </p>

          <div className="grid grid-cols-2 gap-4 w-full mb-8">
            <div className="p-4 rounded-2xl bg-surface border border-border">
              <div className="text-xs text-text-muted font-mono uppercase mb-1">XP Gained</div>
              <div className={`text-xl font-bold font-mono ${finalResult.won ? 'text-emerald-400' : 'text-hp-low'}`}>
                {finalResult.xpChange > 0 ? `+${finalResult.xpChange}` : finalResult.xpChange} XP
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-border">
              <div className="text-xs text-text-muted font-mono uppercase mb-1">Scholar Tier</div>
              <div className="text-xl font-bold font-display text-primary">
                {finalResult.newRank}
              </div>
            </div>
          </div>

          <div className="flex gap-4 w-full">
            <button
              onClick={() => startAiDuel(opponentInfo)}
              className="flex-1 py-3 rounded-xl bg-surface hover:bg-surface-hover text-text-primary border border-border font-bold text-xs transition-colors cursor-pointer"
            >
              Play Again
            </button>
            <button
              onClick={resetToLobby}
              className="flex-1 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-lg shadow-primary/20 transition-colors cursor-pointer"
            >
              Return to Lobby
            </button>
          </div>

        </div>
      )}

    </div>
  )
}
