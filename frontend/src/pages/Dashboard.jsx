import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Pencil, Trash2, Check, X, Plus, Search, BookOpen, Sparkles, Dumbbell, Clock } from 'lucide-react'
import UploadModal from '../components/Upload/UploadModal'
import GamificationBanner from '../components/Gamification/GamificationBanner'
import WeaknessWorkoutModal from '../components/Gamification/WeaknessWorkoutModal'
import Skeleton from '../components/Common/Skeleton'
import OnboardingModal from '../components/Common/OnboardingModal'
import { useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'
import { Document, Page, pdfjs } from 'react-pdf'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

export default function Dashboard() {
  const { user } = useUser()
  const [notebooks, setNotebooks] = useState([])
  const [stats, setStats] = useState(null)
  const [srsDue, setSrsDue] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showConfirmAll, setShowConfirmAll] = useState(false)
  const [showWorkout, setShowWorkout] = useState(false)
  const [notebookToDelete, setNotebookToDelete] = useState(null)

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('sage_onboarding_complete');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  const handleCompleteOnboarding = () => {
    localStorage.setItem('sage_onboarding_complete', 'true');
    setShowOnboarding(false);
  };

  const fetchNotebooks = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notebooks?clerk_id=${user.id}`)
      const data = await res.json()
      if (data.notebooks) {
        setNotebooks(data.notebooks)
      }
    } catch (err) {
      console.error("Error fetching notebooks:", err)
      toast.error('Failed to load notebooks. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  const fetchProgress = async () => {
    if (!user) return;
    try {
      const statsRes = await fetch(`/api/progress/stats/${user.id}`)
      if (statsRes.ok) {
        setStats(await statsRes.json())
      }
      const srsRes = await fetch(`/api/progress/srs-due/${user.id}`)
      if (srsRes.ok) {
        setSrsDue(await srsRes.json())
      }
    } catch (err) {
      console.error("Error fetching progress:", err)
    }
  }

  useEffect(() => {
    fetchNotebooks()
    fetchProgress()
  }, [user])

  const confirmDeleteNotebook = (e, notebook) => {
    e.preventDefault()
    e.stopPropagation()
    setNotebookToDelete(notebook)
  }

  const executeDeleteNotebook = async () => {
    if (!notebookToDelete) return;
    
    try {
      await fetch(`/api/notebooks/${notebookToDelete.id}?clerk_id=${user.id}`, { method: 'DELETE' })
      fetchNotebooks()
      toast.success('Notebook deleted.')
    } catch (err) {
      console.error("Failed to delete notebook", err)
      toast.error('Failed to delete notebook.')
    } finally {
      setNotebookToDelete(null)
    }
  }

  const handleDeleteAll = async () => {
    setShowConfirmAll(false)
    if (!user) return;
    try {
      const res = await fetch(`/api/notebooks?clerk_id=${user.id}`, { method: 'DELETE' })
      const data = await res.json()
      toast.success(data.message || 'All notebooks deleted successfully.')
      fetchNotebooks()
    } catch (err) {
      console.error("Failed to delete all notebooks", err)
      toast.error('Failed to delete all notebooks.')
    }
  }

  const startEdit = (e, notebook) => {
    e.preventDefault()
    e.stopPropagation()
    setEditingId(notebook.id)
    setEditTitle(notebook.title)
  }

  const handleEditSubmit = async (e, id) => {
    e.preventDefault()
    e.stopPropagation()
    if (!editTitle.trim()) return

    try {
      await fetch(`/api/notebooks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitle, clerk_id: user.id })
      })
      setEditingId(null)
      fetchNotebooks()
      toast.success('Notebook renamed.')
    } catch (err) {
      console.error("Failed to update notebook", err)
      toast.error('Failed to rename notebook.')
    }
  }

  const cancelEdit = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setEditingId(null)
  }

  const filteredNotebooks = useMemo(() => {
    if (!searchQuery.trim()) return notebooks
    return notebooks.filter(nb => nb.title.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [notebooks, searchQuery])

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto pb-16 font-sans">

      {showOnboarding && <OnboardingModal onClose={handleCompleteOnboarding} />}

      {/* Dedicated Upload Studio Modal */}
      <UploadModal 
        isOpen={showUploadModal} 
        onClose={() => setShowUploadModal(false)} 
        onUploadSuccess={fetchNotebooks} 
      />

      {/* Weakness Workout Modal */}
      {showWorkout && (
        <WeaknessWorkoutModal 
          onClose={() => setShowWorkout(false)} 
          onComplete={() => {
            setShowWorkout(false);
            fetchProgress();
          }} 
        />
      )}

      {/* Delete All Confirmation Modal */}
      {showConfirmAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="frosted-card max-w-md w-full p-6 rounded-2xl border border-hp-low/30 shadow-2xl"
          >
            <h3 className="text-xl font-bold font-display text-hp-low mb-2">Delete All Notebooks?</h3>
            <p className="text-text-muted text-sm mb-6">
              Are you sure you want to delete ALL your notebooks? This action is permanent and cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setShowConfirmAll(false)} 
                className="px-4 py-2 rounded-xl text-sm font-medium text-text-muted hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteAll} 
                className="px-5 py-2 rounded-xl text-sm font-bold bg-hp-low hover:bg-red-600 text-white transition-colors cursor-pointer shadow-lg shadow-hp-low/20"
              >
                Yes, Delete All
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Single Notebook Confirmation Modal */}
      {notebookToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="frosted-card max-w-md w-full p-6 rounded-2xl border border-hp-low/30 shadow-2xl"
          >
            <h3 className="text-xl font-bold font-display text-hp-low mb-2">Delete Notebook?</h3>
            <p className="text-text-muted text-sm mb-6">
              Are you sure you want to delete <strong className="text-text-primary">"{notebookToDelete.title}"</strong>? All notes and chat history will be lost.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setNotebookToDelete(null)} 
                className="px-4 py-2 rounded-xl text-sm font-medium text-text-muted hover:bg-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={executeDeleteNotebook} 
                className="px-5 py-2 rounded-xl text-sm font-bold bg-hp-low hover:bg-red-600 text-white transition-colors cursor-pointer shadow-lg shadow-hp-low/20"
              >
                Delete
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Command Center Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-3xl font-display font-bold text-text-primary tracking-tight">
              Study Command Center
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              Pro Scholar
            </span>
          </div>
          <p className="text-sm text-text-muted">
            {user?.firstName ? `Welcome back, ${user.firstName}. ` : ''}Select a notebook or upload new course materials.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {srsDue && srsDue.length > 0 && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowWorkout(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 font-semibold text-sm transition-all cursor-pointer"
            >
              <Dumbbell size={16} />
              <span>{srsDue.length} Reviews Due</span>
            </motion.button>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowUploadModal(true)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-primary/25 transition-all cursor-pointer"
          >
            <Plus size={18} />
            <span>New Notebook</span>
          </motion.button>
        </div>
      </div>

      {/* Gamification / XP & Streak Banner */}
      <GamificationBanner stats={stats} />

      {/* Notebooks Section Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold font-display text-text-primary">Your Intelligent Notebooks</h2>
          <span className="px-2 py-0.5 rounded-md bg-surface text-text-muted text-xs font-mono border border-border">
            {notebooks.length} total
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search Bar */}
          <div className="relative flex-1 sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search notebooks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-primary transition-colors font-sans"
            />
          </div>

          {notebooks.length > 0 && (
            <button
              onClick={() => setShowConfirmAll(true)}
              className="p-2 rounded-xl text-text-muted hover:text-hp-low hover:bg-hp-low/10 border border-transparent hover:border-hp-low/20 transition-colors cursor-pointer"
              title="Delete all notebooks"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Notebooks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredNotebooks.map(nb => (
          <motion.div
            key={nb.id}
            whileHover={{ scale: 1.02, translateY: -4 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="h-full"
          >
            <Link 
              to={`/notebooks/${nb.id}`} 
              className="block h-full frosted-card rounded-2xl border border-border overflow-hidden flex flex-col group transition-all duration-300 hover:border-primary/40 hover:shadow-xl"
            >
              {/* PDF Preview Top Banner */}
              <div className="h-44 w-full bg-surface/50 border-b border-border relative overflow-hidden flex items-center justify-center">
                {nb.pdf_url ? (
                  <div className="absolute -top-10 scale-90 pointer-events-none opacity-75 group-hover:opacity-100 transition-opacity duration-300">
                    <Document file={nb.pdf_url} loading={<Skeleton type="block" className="w-[300px] h-[350px]" />}>
                      <Page pageNumber={1} width={320} renderTextLayer={false} renderAnnotationLayer={false} />
                    </Document>
                  </div>
                ) : (
                  <div className="text-text-muted flex flex-col items-center gap-2">
                    <BookOpen size={36} className="opacity-30" />
                    <span className="text-xs font-mono opacity-50">Empty Notebook</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent opacity-80 pointer-events-none" />
                
                {/* Floating Tag */}
                <div className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-lg bg-surface/90 backdrop-blur-sm border border-border text-[11px] font-mono text-text-muted">
                  PDF Active
                </div>
              </div>

              {/* Card Footer Details */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                {editingId === nb.id ? (
                  <div className="flex items-center gap-2 z-10" onClick={e => e.preventDefault()}>
                    <input 
                      type="text" 
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 bg-surface border border-border rounded-lg px-3 py-1.5 text-text-primary text-sm font-sans focus:outline-none focus:border-primary"
                      autoFocus
                    />
                    <button onClick={(e) => handleEditSubmit(e, nb.id)} className="p-1.5 rounded-md bg-hp-full/20 text-hp-full hover:bg-hp-full/30">
                      <Check size={16} />
                    </button>
                    <button onClick={cancelEdit} className="p-1.5 rounded-md bg-hp-low/20 text-hp-low hover:bg-hp-low/30">
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-between items-start z-10">
                    <h3 className="text-base font-bold font-display text-text-primary truncate flex-1 group-hover:text-primary transition-colors" title={nb.title}>
                      {nb.title}
                    </h3>
                    <div className="ml-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => startEdit(e, nb)} 
                        className="p-1.5 rounded-lg text-text-muted hover:bg-surface hover:text-primary transition-colors cursor-pointer" 
                        title="Rename"
                      >
                        <Pencil size={14} />
                      </button>
                      <button 
                        onClick={(e) => confirmDeleteNotebook(e, nb)} 
                        className="p-1.5 rounded-lg text-text-muted hover:bg-surface hover:text-hp-low transition-colors cursor-pointer" 
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-text-muted mt-4 pt-3 border-t border-border/50 font-mono">
                  <span className="flex items-center gap-1.5">
                    <Clock size={12} />
                    {new Date(nb.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span className="text-primary font-sans font-semibold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                    Open AI Chat →
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}

        {/* Empty State */}
        {notebooks.length === 0 && !loading && (
          <div className="col-span-full py-16 px-6 frosted-card rounded-3xl border border-dashed border-border flex flex-col items-center justify-center text-center">
            <div className="p-4 rounded-2xl bg-primary/10 text-primary mb-4 border border-primary/20">
              <Sparkles size={36} />
            </div>
            <h3 className="text-xl font-bold font-display text-text-primary mb-2">No Notebooks Created Yet</h3>
            <p className="text-sm text-text-muted max-w-md mb-6">
              Transform your textbooks, PDF notes, or lecture transcripts into your personal AI tutor in seconds.
            </p>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-sm shadow-lg shadow-primary/25 transition-all cursor-pointer"
            >
              <Plus size={18} />
              <span>Upload Your First PDF</span>
            </motion.button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <>
            <Skeleton type="card" className="h-[280px]" />
            <Skeleton type="card" className="h-[280px]" />
            <Skeleton type="card" className="h-[280px]" />
          </>
        )}
      </div>
    </div>
  )
}

