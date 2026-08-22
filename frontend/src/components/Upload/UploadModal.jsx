import React, { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { UploadCloud, FileText, CheckCircle2, Loader2, X, Sparkles, AlertCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useUser } from '@clerk/clerk-react'

export default function UploadModal({ isOpen, onClose, onUploadSuccess }) {
  const { user } = useUser()
  const navigate = useNavigate()
  const [dragActive, setDragActive] = useState(false)
  const [status, setStatus] = useState('idle') // idle, uploading, processing, success, error
  const [file, setFile] = useState(null)
  const [customTitle, setCustomTitle] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [createdNotebookId, setCreatedNotebookId] = useState(null)
  const inputRef = useRef(null)

  if (!isOpen) return null

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0])
    }
  }

  const handleFileSelected = (uploadedFile) => {
    const filename = uploadedFile.name.toLowerCase()
    const isSupported = uploadedFile.type === 'application/pdf' || 
                        uploadedFile.type === 'text/markdown' || 
                        uploadedFile.type === 'text/plain' || 
                        filename.endsWith('.pdf') || 
                        filename.endsWith('.md') || 
                        filename.endsWith('.markdown') || 
                        filename.endsWith('.txt')
    if (!isSupported) {
      setErrorMsg('Please upload a valid PDF, Markdown (.md), or Text (.txt) document.')
      setStatus('error')
      return
    }
    setFile(uploadedFile)
    setCustomTitle(uploadedFile.name.replace(/\.[^/.]+$/, ""))
    setErrorMsg('')
  }

  const handleStartUpload = async () => {
    if (!file) return

    setStatus('uploading')
    setErrorMsg('')

    try {
      const finalTitle = customTitle.trim() || file.name.replace(/\.[^/.]+$/, '')

      // 1. Create notebook in DB
      const nbRes = await fetch('/api/notebooks/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: customTitle || file.name.replace(/\.[^/.]+$/, ""),
          clerk_id: user?.id 
        })
      })

      if (!nbRes.ok) throw new Error("Failed to initialize notebook container")
      const nbData = await nbRes.json()
      const notebookId = nbData.notebook.id
      setCreatedNotebookId(notebookId)

      setStatus('processing')

      // 2. Upload and Process Document
      const formData = new FormData()
      formData.append('file', file)

      const uploadRes = await fetch(`/api/notebooks/${notebookId}/upload`, {
        method: 'POST',
        body: formData
      })

      if (!uploadRes.ok) {
        const errData = await uploadRes.json()
        throw new Error(errData.detail || "Failed to parse and vectorize document")
      }

      setStatus('success')
      toast.success('Notebook successfully created!')
      if (onUploadSuccess) onUploadSuccess()

      setTimeout(() => {
        onClose()
        navigate(`/notebooks/${notebookId}`)
      }, 1200)

    } catch (error) {
      console.error("Upload error:", error)
      setErrorMsg(error.message || 'An error occurred during upload.')
      setStatus('error')
    }
  }

  const resetState = () => {
    setStatus('idle')
    setFile(null)
    setCustomTitle('')
    setErrorMsg('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-[var(--sage-surface)] w-full max-w-xl p-6 sm:p-8 rounded-3xl border border-[var(--sage-border)] shadow-xl relative overflow-hidden"
      >
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-primary/20 blur-[60px] pointer-events-none rounded-full" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-text-primary">Create Intelligent Notebook</h2>
              <p className="text-xs text-text-muted">Vectorize textbooks, Markdown notes, lecture slides, and TXT</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={status === 'uploading' || status === 'processing'}
            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-surface transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="mt-6 flex flex-col gap-5 relative z-10">
          {status === 'idle' && !file && (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
                dragActive
                  ? 'border-primary bg-primary/10 scale-[1.01]'
                  : 'border-border hover:border-primary/50 hover:bg-surface/50'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.md,.markdown,.txt"
                className="hidden"
                onChange={handleChange}
              />
              <div className="p-4 rounded-2xl bg-primary/10 text-primary mb-4 border border-primary/20">
                <UploadCloud size={36} />
              </div>
              <h3 className="text-base font-bold text-text-primary mb-1">Click to browse or drag & drop documents</h3>
              <p className="text-xs text-text-muted max-w-xs">Supports PDF (.pdf), Markdown (.md), and Text (.txt) files (up to 30MB)</p>
            </div>
          )}

          {status === 'idle' && file && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-2xl bg-surface border border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                    <FileText size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text-primary truncate max-w-[280px]">{file.name}</p>
                    <p className="text-xs text-text-muted font-mono">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                </div>
                <button
                  onClick={resetState}
                  className="text-xs text-hp-low hover:underline p-1 cursor-pointer"
                >
                  Change file
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
                  Notebook Title
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g., Biology 101 - Neurobiology"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-text-primary text-sm font-sans focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl text-sm font-medium text-text-muted hover:text-text-primary hover:bg-surface transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStartUpload}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold bg-primary hover:bg-primary-hover text-white transition-all shadow-lg shadow-primary/25 cursor-pointer flex items-center gap-2"
                >
                  <Sparkles size={16} />
                  Build Notebook
                </button>
              </div>
            </div>
          )}

          {status === 'uploading' && (
            <div className="py-10 flex flex-col items-center text-center">
              <Loader2 size={44} className="animate-spin text-primary mb-4" />
              <h3 className="text-lg font-bold text-text-primary mb-1">Uploading Document...</h3>
              <p className="text-xs text-text-muted">Transferring {file?.name} securely</p>
            </div>
          )}

          {status === 'processing' && (
            <div className="py-10 flex flex-col items-center text-center">
              <div className="relative mb-4">
                <Loader2 size={48} className="animate-spin text-primary" />
                <Sparkles size={18} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-teal-400" />
              </div>
              <h3 className="text-lg font-bold text-text-primary mb-1">Vectorizing Knowledge Base...</h3>
              <p className="text-xs text-text-muted max-w-sm">
                Parsing text chunks, computing semantic embeddings, and generating study vectors.
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="py-10 flex flex-col items-center text-center">
              <div className="p-3 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-4">
                <CheckCircle2 size={44} />
              </div>
              <h3 className="text-lg font-bold text-emerald-400 mb-1">Notebook Ready!</h3>
              <p className="text-xs text-text-muted">Opening your AI workspace...</p>
            </div>
          )}

          {status === 'error' && (
            <div className="py-6 flex flex-col items-center text-center">
              <div className="p-3 rounded-full bg-hp-low/10 text-hp-low border border-hp-low/20 mb-4">
                <AlertCircle size={40} />
              </div>
              <h3 className="text-lg font-bold text-hp-low mb-1">Upload Encountered An Issue</h3>
              <p className="text-xs text-text-muted max-w-sm mb-6">{errorMsg}</p>
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl text-sm font-medium text-text-muted hover:bg-surface transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={resetState}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
