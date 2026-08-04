import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Send, Sparkles, BookOpen, Brain, Mic, Settings, Lightbulb, MapPin, CheckCircle2, XCircle, ExternalLink, Edit3, PanelLeftClose, PanelLeftOpen, Trash2, FileText, ChevronLeft, ChevronRight, Copy, Download, Printer, Layers, PlayCircle, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { GitGraph } from 'lucide-react'
import MindMapCanvas from '../components/MindMap/MindMapCanvas'
import AudioRoom from '../components/Audio/AudioRoom'
import WhiteboardCanvas from '../components/Workflows/WhiteboardCanvas'
import NotesEditor from '../components/Workflows/NotesEditor'
import ChapterMasteryHeatmap from '../components/Syllabus/ChapterMasteryHeatmap'
import { useTheme } from '../context/ThemeContext'
import QuizResults from '../components/Quiz/QuizResults'
import toast from 'react-hot-toast'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import Skeleton from '../components/Common/Skeleton'
import ErrorBoundary from '../components/Common/ErrorBoundary'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

export default function Notebook() {
  const { id } = useParams()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  const [isContextCollapsed, setIsContextCollapsed] = useState(
    // Auto-collapse on mobile
    typeof window !== 'undefined' && window.innerWidth < 768
  )
  const messagesEndRef = useRef(null)

  // Document / PDF Viewer State
  const [pdfUrl, setPdfUrl] = useState(null)
  const [pdfSources, setPdfSources] = useState([])
  const [selectedSource, setSelectedSource] = useState(null)
  const [sourceTextContent, setSourceTextContent] = useState(null)
  const [numPages, setNumPages] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pdfLoading, setPdfLoading] = useState(true)

  // Summary State
  const [summary, setSummary] = useState(null)
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false)
  const [complexity, setComplexity] = useState('College')

  // Quiz State
  const [quizzes, setQuizzes] = useState([])
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false)
  const [quizDifficulty, setQuizDifficulty] = useState('Medium')
  const [numQuestions, setNumQuestions] = useState(5)
  const [userAnswers, setUserAnswers] = useState({})
  const [quizResults, setQuizResults] = useState(null)

  // Chat State
  const [socraticMode, setSocraticMode] = useState(false)

  // MindMap State
  const [mindmapData, setMindmapData] = useState(null)
  const [isGeneratingMindmap, setIsGeneratingMindmap] = useState(false)
  
  const { theme } = useTheme()

  const loadSourceContent = async (source) => {
    if (!source) return
    setSelectedSource(source)
    const isMdOrTxt = source.filename.toLowerCase().endsWith('.md') || 
                      source.filename.toLowerCase().endsWith('.markdown') || 
                      source.filename.toLowerCase().endsWith('.txt')

    if (isMdOrTxt && source.pdf_url) {
      try {
        setPdfLoading(true)
        const res = await fetch(source.pdf_url)
        const text = await res.text()
        setSourceTextContent(text)
        setPdfUrl(null)
      } catch (err) {
        console.error('Failed to load markdown/text source:', err)
      } finally {
        setPdfLoading(false)
      }
    } else if (source.pdf_url) {
      setSourceTextContent(null)
      setPdfUrl(source.pdf_url)
    }
  }

  // ── Fetch sources for the context panel ──
  useEffect(() => {
    const fetchSources = async () => {
      setPdfLoading(true)
      try {
        const res = await fetch(`/api/notebooks/${id}/sources`)
        const data = await res.json()
        if (data.sources && data.sources.length > 0) {
          setPdfSources(data.sources)
          // Find the first source
          const firstSource = data.sources.find(s => s.pdf_url) || data.sources[0]
          if (firstSource) {
            await loadSourceContent(firstSource)
          }
        }
      } catch (err) {
        console.warn('Could not fetch sources:', err)
      } finally {
        setPdfLoading(false)
      }
    }
    fetchSources()
  }, [id])

  // ── Server-side chat persistence: Load messages from DB ──
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const res = await fetch(`/api/notebooks/${id}/messages`)
        const data = await res.json()
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages.map(m => ({
            role: m.role,
            content: m.content,
            citations: m.citations || []
          })))
        } else {
          // Fallback: try localStorage
          const saved = localStorage.getItem(`sage_chat_${id}`)
          if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed)
          }
        }
      } catch (err) {
        // Fallback to localStorage if server is down
        console.warn('Could not load messages from server, using localStorage:', err)
        try {
          const saved = localStorage.getItem(`sage_chat_${id}`)
          if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed)
          }
        } catch (e) { /* ignore */ }
      }
    }
    loadMessages()
  }, [id])

  // ── Persist chat to localStorage as a cache ──
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(`sage_chat_${id}`, JSON.stringify(messages))
      } catch (err) {
        console.warn('Failed to save chat to localStorage:', err)
      }
    }
  }, [messages, id])

  // ── Save messages to server after assistant finishes typing ──
  const saveMessagesToServer = async (userMsg, assistantMsg) => {
    try {
      await fetch(`/api/notebooks/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([
          { role: userMsg.role, content: userMsg.content, citations: null },
          { role: assistantMsg.role, content: assistantMsg.content, citations: assistantMsg.citations || null }
        ])
      })
    } catch (err) {
      console.warn('Failed to save messages to server:', err)
    }
  }

  const clearChat = async () => {
    setMessages([])
    localStorage.removeItem(`sage_chat_${id}`)
    try {
      await fetch(`/api/notebooks/${id}/messages`, { method: 'DELETE' })
    } catch (err) { /* ignore */ }
    toast.success('Chat history cleared')
  }

  const handleSourceClick = (page) => {
    if (pdfUrl && page) {
      setCurrentPage(page)
      setIsContextCollapsed(false)
      toast.success(`Jumped to page ${page}`)
    } else {
      toast('PDF viewer not available for this source', { icon: 'ℹ️' })
    }
  }

  const generateQuiz = async () => {
    setIsGeneratingQuiz(true)
    setQuizzes([])
    setQuizResults(null)
    setUserAnswers({})
    try {
      const res = await fetch(`/api/notebooks/${id}/quiz/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ num_questions: numQuestions, difficulty: quizDifficulty })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to generate quiz')
      if (data.quizzes) {
        setQuizzes(data.quizzes)
        toast.success(`${data.quizzes.length} questions generated!`)
      }
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to generate quiz. Please try again.')
    } finally {
      setIsGeneratingQuiz(false)
    }
  }

  const submitQuiz = async () => {
    const answersArray = Object.keys(userAnswers).map(qId => ({
      quiz_id: qId,
      selected_answer: userAnswers[qId].answer,
      confidence: userAnswers[qId].confidence
    }))
    try {
      const res = await fetch(`/api/notebooks/${id}/quiz/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: answersArray })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to submit quiz')
      setQuizResults(data)
      toast.success('Quiz submitted! Check your results below.')
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to submit quiz. Please try again.')
    }
  }

  const generateSummary = async () => {
    setIsGeneratingSummary(true)
    setSummary(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complexity_level: complexity })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Failed to generate summary')
      setSummary(data.summary)
      toast.success('Summary generated successfully!')
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to generate summary. Please try again.')
      setSummary(null)
    } finally {
      setIsGeneratingSummary(false)
    }
  }


  const generateMindmap = async () => {
    setIsGeneratingMindmap(true)
    setMindmapData(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/mindmap`, {
        method: 'POST',
      })
      const data = await res.json()
      if (res.ok) {
        setMindmapData(data)
        toast.success('Mind map generated!')
      } else {
        throw new Error(data.detail || 'Failed to generate mind map')
      }
    } catch (err) {
      console.error(err)
      toast.error(err.message || 'Failed to generate mind map. Please try again.')
    } finally {
      setIsGeneratingMindmap(false)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsTyping(true)

    const assistantMessage = { role: 'assistant', content: '', citations: [] }
    setMessages(prev => [...prev, assistantMessage])

    try {
      const response = await fetch(`/api/notebooks/${id}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input, 
          socratic_mode: socraticMode,
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.content }))
        })
      })

      if (!response.body) throw new Error("No response body")

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop()

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6)
            if (dataStr === '[DONE]') {
              setIsTyping(false)
              continue
            }
            
            try {
              const data = JSON.parse(dataStr)
              if (data.type === 'citations') {
                setMessages(prev => {
                  const newMsgs = [...prev]
                  const lastIndex = newMsgs.length - 1
                  newMsgs[lastIndex] = { ...newMsgs[lastIndex], citations: data.citations }
                  return newMsgs
                })
              } else if (data.type === 'text') {
                const textChunk = data.content.replace(/\\n/g, '\n')
                setMessages(prev => {
                  const newMsgs = [...prev]
                  const lastIndex = newMsgs.length - 1
                  newMsgs[lastIndex] = { ...newMsgs[lastIndex], content: newMsgs[lastIndex].content + textChunk }
                  return newMsgs
                })
              } else if (data.type === 'error') {
                console.error("Server Error:", data.content)
                toast.error('Server error while generating response.')
                setIsTyping(false)
              }
            } catch (err) {
              console.error("Error parsing SSE data", err)
            }
          }
        }
      }
    } catch (error) {
      console.error("Fetch error:", error)
      toast.error('Failed to send message. Is the server running?')
      setIsTyping(false)
    }

    // Save the completed exchange to the server
    setMessages(prev => {
      const lastUser = prev.filter(m => m.role === 'user').pop()
      const lastAssistant = prev.filter(m => m.role === 'assistant').pop()
      if (lastUser && lastAssistant && lastAssistant.content) {
        saveMessagesToServer(lastUser, lastAssistant)
      }
      return prev
    })
  }

  const tabs = [
    { id: 'chat', label: 'Chat', icon: Sparkles },
    { id: 'syllabus', label: 'Syllabus & Mastery', icon: Layers },
    { id: 'summary', label: 'Summary', icon: BookOpen },
    { id: 'quiz', label: 'Quiz', icon: Brain },
    { id: 'mindmap', label: 'Mind Map', icon: GitGraph },
    { id: 'audio', label: 'Audio', icon: Mic },
    { id: 'whiteboard', label: 'Whiteboard', icon: Edit3 },
    { id: 'notes', label: 'Study Notes', icon: BookOpen },
  ]

  const handleCopySummary = () => {
    if (summary) {
      navigator.clipboard.writeText(summary);
      toast.success('Summary copied to clipboard!');
    }
  };

  const handleDownloadSummary = () => {
    if (!summary) return;
    const blob = new Blob([summary], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SAGE_Summary_${notebook?.title || 'Notes'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Summary downloaded!');
  };

  return (
    <div className="flex h-full w-full relative overflow-hidden bg-background font-sans">
      
      {/* Collapsible Document Context Panel */}
      <AnimatePresence>
        {!isContextCollapsed && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 380, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="h-full border-r border-border bg-surface/50 flex-col shrink-0 overflow-hidden relative hidden md:flex"
          >
            {/* Context Panel Header */}
            <div className="p-4 flex justify-between items-center border-b border-border">
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <FileText size={16} className="text-indigo-400" /> 
                {selectedSource?.filename ? (
                  <span className="truncate max-w-[180px]">{selectedSource.filename}</span>
                ) : (
                  'Document Viewer'
                )}
              </h3>
              <button 
                onClick={() => setIsContextCollapsed(true)}
                className="text-text-muted hover:text-white transition-colors"
                aria-label="Collapse document viewer panel"
              >
                <PanelLeftClose size={18} />
              </button>
            </div>

            {/* Document Viewer Content */}
            <div className="flex-1 overflow-y-auto bg-surface">
              {pdfLoading ? (
                <div className="flex flex-col h-full p-4">
                  <Skeleton type="block" className="flex-1 min-h-[400px]" />
                </div>
              ) : sourceTextContent ? (
                <div className="p-5 prose prose-invert max-w-none text-xs leading-relaxed text-text-primary select-text">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {sourceTextContent}
                  </ReactMarkdown>
                </div>
              ) : pdfUrl ? (
                <Document
                  file={pdfUrl}
                  onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                  onLoadError={(err) => console.error('PDF load error:', err)}
                  loading={
                    <div className="flex flex-col h-full p-4">
                      <Skeleton type="block" className="flex-1 min-h-[400px]" />
                    </div>
                  }
                >
                  <Page
                    pageNumber={currentPage}
                    width={340}
                    renderTextLayer={true}
                    renderAnnotationLayer={true}
                  />
                </Document>
              ) : (
                <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                  <BookOpen size={48} className="text-text-muted mb-4" />
                  <p className="text-sm text-text-muted">No document uploaded yet. Upload a PDF or Markdown note to view it here alongside your tools.</p>
                </div>
              )}
            </div>

            {/* Page Navigation (only when PDF is loaded) */}
            {pdfUrl && numPages && (
              <div className="p-3 border-t border-border flex items-center justify-between bg-surface/80">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="p-1.5 rounded-lg bg-surface text-text-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs text-text-muted font-mono">
                  Page {currentPage} / {numPages}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}
                  disabled={currentPage >= numPages}
                  className="p-1.5 rounded-lg bg-surface text-text-primary hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            {/* Source File List */}
            {pdfSources.length > 0 && (
              <div className="p-3 border-t border-border bg-surface/60">
                <p className="text-xs text-text-muted uppercase font-semibold mb-2">Sources</p>
                <div className="flex flex-col gap-1">
                  {pdfSources.filter(s => s.filename !== 'Study Notes').map(src => (
                    <button
                      key={src.id}
                      onClick={() => loadSourceContent(src)}
                      className={`flex items-center gap-2 text-xs py-1 px-2 rounded-lg transition-colors text-left w-full cursor-pointer ${
                        selectedSource?.id === src.id ? 'bg-indigo-500/20 text-indigo-300 font-medium' : 'text-text-muted hover:text-slate-200 hover:bg-surface/50'
                      }`}
                    >
                      <FileText size={12} className="text-indigo-400 shrink-0" />
                      <span className="truncate">{src.filename}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Arena */}
      <div className="flex-1 relative flex flex-col h-full min-w-0 bg-background">
        
        {/* Toggle Context Button (when collapsed) — desktop only */}
        <AnimatePresence>
          {isContextCollapsed && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setIsContextCollapsed(false)}
              className="absolute top-4 left-4 z-40 p-2 bg-surface/80 backdrop-blur-md rounded-lg text-text-primary hover:text-white border border-border/50 shadow-lg transition-colors hidden md:flex"
              aria-label="Open document context panel"
            >
              <PanelLeftOpen size={20} />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Dynamic Tool Content */}
        <div className="flex-1 overflow-hidden relative pb-20 md:pb-24">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full overflow-y-auto"
            >
              <div className="h-full">
          {activeTab === 'notes' && (
            <NotesEditor notebookId={id} />
          )}

          {activeTab === 'chat' && (
            <>
              <div className="chat-area">
                {messages.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '1rem' }}>
                    <Sparkles size={48} style={{ opacity: 0.3, color: 'var(--primary)' }} />
                    <p>Ask anything about your notes.</p>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div key={i} className={`msg-bubble msg-${msg.role === 'user' ? 'user' : 'ai'}`}>
                      <div className="prose">
                        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {msg.content}
                        </ReactMarkdown>
                        {msg.role === 'assistant' && msg.content === '' && isTyping && i === messages.length - 1 && (
                          <span style={{ display: 'inline-flex', gap: '0.25rem', marginTop: '0.5rem' }}>
                            <span style={{ width: 6, height: 6, background: 'var(--text-muted)', borderRadius: '50%', animation: 'pulse 1s infinite' }}></span>
                            <span style={{ width: 6, height: 6, background: 'var(--text-muted)', borderRadius: '50%', animation: 'pulse 1s infinite 0.2s' }}></span>
                            <span style={{ width: 6, height: 6, background: 'var(--text-muted)', borderRadius: '50%', animation: 'pulse 1s infinite 0.4s' }}></span>
                          </span>
                        )}
                      </div>
                      
                      {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
                          <span className="text-xs font-semibold text-text-muted uppercase w-full font-sans">Sources</span>
                          {msg.citations.map((cit, idx) => (
                            <button 
                              key={idx} 
                              onClick={() => handleSourceClick(cit.page_number)} 
                              className="px-2 py-1 rounded-md bg-citation/10 border border-citation/20 text-xs text-citation cursor-pointer transition-all hover:bg-citation/20 flex items-center gap-1 font-mono"
                            >
                              <FileText size={10} /> {cit.filename} (Pg. {cit.page_number})
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="chat-input-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                  {messages.length > 0 && (
                    <button 
                      onClick={clearChat} 
                      className="text-text-muted hover:text-red-400 transition-colors flex items-center gap-1 text-xs"
                      aria-label="Clear chat history"
                    >
                      <Trash2 size={14} /> Clear
                    </button>
                  )}
                  <div className="ml-auto flex items-center gap-2">
                    <span style={{ color: socraticMode ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 500 }}>Socratic Tutor</span>
                    <input type="checkbox" checked={socraticMode} onChange={(e) => setSocraticMode(e.target.checked)} style={{ cursor: 'pointer' }} aria-label="Toggle Socratic tutor mode" />
                  </div>
                </div>
                <form onSubmit={handleSend} className="chat-form">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask a question about your notes..."
                    disabled={isTyping}
                    className="chat-input"
                    aria-label="Chat message input"
                  />
                  <button type="submit" disabled={!input.trim() || isTyping} className="send-btn" aria-label="Send message">
                    <Send size={18} />
                  </button>
                </form>
              </div>
            </>
          )}

          {activeTab === 'summary' && (
            <div className="content-scroll-area">
              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <div className="tool-card">
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Generate Study Summary</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Complexity Level</label>
                      <div className="tabs-container" style={{ width: 'fit-content' }}>
                        {['High School', 'College', 'Post-Grad'].map(level => (
                          <button key={level} onClick={() => setComplexity(level)} className={`tab-btn ${complexity === level ? 'active' : ''}`}>
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button onClick={generateSummary} disabled={isGeneratingSummary} className="btn-primary" style={{ width: 'fit-content' }} aria-label="Generate study summary">
                      <BookOpen size={18} />
                      <span>{isGeneratingSummary ? 'Generating...' : 'Generate Summary'}</span>
                    </button>
                  </div>
                </div>

                {isGeneratingSummary && (
                  <div className="tool-card animate-fade-in mt-4">
                    <Skeleton type="text" count={6} />
                  </div>
                )}

                {summary && !isGeneratingSummary && (
                  <div className="tool-card animate-fade-in mt-4 relative group">
                    <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={handleCopySummary} className="p-2 bg-surface/80 hover:bg-indigo-500/20 text-text-primary hover:text-indigo-400 rounded-lg transition-colors border border-border/50 hover:border-indigo-500/50 backdrop-blur-sm" aria-label="Copy to clipboard">
                        <Copy size={16} />
                      </button>
                      <button onClick={handleDownloadSummary} className="p-2 bg-surface/80 hover:bg-emerald-500/20 text-text-primary hover:text-emerald-400 rounded-lg transition-colors border border-border/50 hover:border-emerald-500/50 backdrop-blur-sm" aria-label="Download as Markdown">
                        <Download size={16} />
                      </button>
                    </div>
                    <div className="prose prose-invert max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {summary}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="content-scroll-area">
              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                {!quizzes.length && (
                  <div className="tool-card">
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem' }}>Generate Quiz</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Number of Questions: {numQuestions}</label>
                        <input type="range" min="3" max="15" value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)} style={{ width: '100%', cursor: 'pointer' }} aria-label={`Number of questions: ${numQuestions}`} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Difficulty</label>
                        <div className="tabs-container" style={{ flexWrap: 'wrap', width: 'fit-content' }}>
                          {['Easy', 'Medium', 'Hard', 'Olympic'].map(level => (
                            <button key={level} onClick={() => setQuizDifficulty(level)} className={`tab-btn ${quizDifficulty === level ? 'active' : ''}`}>
                              {level}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button onClick={generateQuiz} disabled={isGeneratingQuiz} className="btn-primary" style={{ width: '100%' }} aria-label="Generate quiz">
                        {isGeneratingQuiz ? <Settings size={18} className="spinner" /> : <Brain size={18} />}
                        <span>{isGeneratingQuiz ? 'Generating Quiz...' : 'Create My Quiz'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {isGeneratingQuiz && (
                  <div className="mt-6 space-y-4">
                    <Skeleton type="card" className="h-[250px]" />
                    <Skeleton type="card" className="h-[250px]" />
                  </div>
                )}

                {!isGeneratingQuiz && quizzes.length > 0 && (
                  !quizResults ? (
                    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>Quiz Time!</h3>
                          <button onClick={() => window.print()} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Printer size={16} /> Save as PDF
                          </button>
                        </div>
                        
                        {quizzes.map((q, idx) => {
                          const ansObj = userAnswers[q.id] || {}
                          
                          return (
                            <div key={q.id} className="tool-card" style={{ border: '1px solid var(--border)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                <h4 style={{ fontSize: '1.1rem', fontWeight: 500 }}>
                                  <span style={{ color: 'var(--text-muted)', marginRight: '0.5rem' }}>{idx + 1}.</span> 
                                  {q.question}
                                </h4>
                                {q.options?._cognitive_level && (
                                  <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', color: 'var(--text-muted)' }}>
                                    {q.options._cognitive_level}
                                  </span>
                                )}
                              </div>
                              
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                {Object.entries(q.options).filter(([key]) => !key.startsWith('_')).map(([key, text]) => {
                                  const isSelected = ansObj.answer === key
                                  
                                  let btnClass = "quiz-option"
                                  if (isSelected) btnClass += " selected"

                                  return (
                                    <button
                                      key={key}
                                      onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: { ...prev[q.id], answer: key, confidence: prev[q.id]?.confidence || null } }))}
                                      className={btnClass}
                                      aria-label={`Option ${key}: ${text}`}
                                    >
                                      <span style={{ fontWeight: 600, marginRight: '0.75rem', opacity: 0.8 }}>{key}</span> {text}
                                    </button>
                                  )
                                })}
                              </div>

                              {(q.options?._difficulty === 'hard' || q.options?._difficulty === 'olympic') && q.options?._hints && (
                                <div className="mt-4 pt-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Need a Hint?</span>
                                    {(ansObj.hintTier || 0) === 0 && (
                                      <button onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: { ...prev[q.id], hintTier: 1 } }))} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--accent)', background: 'rgba(245, 158, 11, 0.1)', border: 'none', padding: '0.25rem 0.5rem', borderRadius: '4px', cursor: 'pointer' }}>
                                        <Lightbulb size={14} /> Concept Hint (-5 XP)
                                      </button>
                                    )}
                                    {(ansObj.hintTier || 0) === 1 && (
                                      <button onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: { ...prev[q.id], hintTier: 2 } }))} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--primary)', background: 'rgba(79, 70, 229, 0.1)', border: 'none', padding: '0.25rem 0.5rem', borderRadius: '4px', cursor: 'pointer' }}>
                                        <MapPin size={14} /> Context Hint (-10 XP)
                                      </button>
                                    )}
                                  </div>
                                  {(ansObj.hintTier || 0) >= 1 && (
                                    <div style={{ padding: '0.75rem', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent)', fontSize: '0.875rem', marginBottom: '0.5rem', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                                      <strong style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.25rem' }}><Lightbulb size={14} /> Tier 1:</strong>
                                      {q.options._hints.tier_1}
                                    </div>
                                  )}
                                  {(ansObj.hintTier || 0) >= 2 && (
                                    <div style={{ padding: '0.75rem', borderRadius: '4px', background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)', fontSize: '0.875rem', border: '1px solid rgba(79, 70, 229, 0.2)' }}>
                                      <strong style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.25rem' }}><MapPin size={14} /> Tier 2:</strong>
                                      {q.options._hints.tier_2}
                                    </div>
                                  )}
                                </div>
                              )}

                              {ansObj.answer && (
                                <div className="animate-fade-in" style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-sm)' }}>
                                  <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>How confident are you in this answer?</p>
                                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    {['Low', 'Medium', 'High'].map(conf => (
                                      <button 
                                        key={conf}
                                        onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: { ...prev[q.id], confidence: conf } }))}
                                        style={{ 
                                          flex: 1, 
                                          padding: '0.5rem', 
                                          borderRadius: '4px',
                                          fontSize: '0.875rem',
                                          border: ansObj.confidence === conf ? '1px solid var(--primary)' : '1px solid var(--border)',
                                          background: ansObj.confidence === conf ? 'rgba(79, 70, 229, 0.1)' : 'transparent',
                                          color: ansObj.confidence === conf ? 'var(--primary)' : 'var(--text-muted)',
                                          cursor: 'pointer'
                                        }}
                                        aria-label={`Confidence: ${conf}`}
                                      >
                                        {conf}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}

                        <button 
                          onClick={submitQuiz} 
                          disabled={Object.keys(userAnswers).length !== quizzes.length || !Object.values(userAnswers).every(a => a.confidence)} 
                          className="btn-primary" 
                          style={{ width: '100%' }}
                          aria-label="Submit quiz answers"
                        >
                          Submit Answers
                        </button>
                      </div>
                    ) : (
                      <QuizResults 
                        quizzes={quizzes} 
                        userAnswers={userAnswers} 
                        quizResults={quizResults} 
                        onSourceClick={handleSourceClick}
                        onRetake={() => {
                          setUserAnswers({});
                          setQuizResults(null);
                        }} 
                      />
                    )
                )}
              </div>
            </div>
          )}

          {activeTab === 'mindmap' && (
            <div className="relative w-full h-full">
              <ErrorBoundary>
                <MindMapCanvas 
                  notebookId={id}
                  mindmapData={mindmapData}
                  isGenerating={isGeneratingMindmap}
                  onGenerate={generateMindmap}
                  theme={theme}
                />
              </ErrorBoundary>
              {isGeneratingMindmap && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-surface/50 backdrop-blur-sm">
                  <div className="w-[400px] h-[300px]">
                    <Skeleton type="block" />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'syllabus' && (
            <div className="relative w-full h-full overflow-y-auto pb-8">
              <ChapterMasteryHeatmap 
                notebookId={id} 
                onStartQuiz={(mod) => {
                  setActiveTab('quiz');
                  generateQuiz();
                }}
              />
            </div>
          )}

          {activeTab === 'audio' && (
            <AudioRoom notebookId={id} />
          )}

          {activeTab === 'whiteboard' && (
            <WhiteboardCanvas />
          )}

          {activeTab !== 'chat' && activeTab !== 'syllabus' && activeTab !== 'summary' && activeTab !== 'quiz' && activeTab !== 'mindmap' && activeTab !== 'audio' && activeTab !== 'whiteboard' && activeTab !== 'notes' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', gap: '1rem' }}>
              <Settings size={48} className="spinner" style={{ animationDuration: '4s', opacity: 0.3 }} />
              <p>The {tabs.find(t => t.id === activeTab)?.label} tab is coming in future weeks!</p>
            </div>
          )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Floating Pill Dock */}
      <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)]">
        <div className="flex items-center gap-1 p-1.5 md:p-2 rounded-2xl bg-surface/90 backdrop-blur-xl border border-border/50 shadow-2xl overflow-x-auto" role="tablist" aria-label="Notebook tools">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center h-10 w-10 md:h-12 md:w-12 rounded-xl transition-colors duration-200 group shrink-0 ${isActive ? 'text-indigo-400' : 'text-text-muted hover:text-slate-200 hover:bg-surface'}`}
                role="tab"
                aria-selected={isActive}
                aria-label={tab.label}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeDockIndicator"
                    className="absolute inset-0 bg-indigo-500/10 border border-indigo-500/20 rounded-xl"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <tab.icon size={20} className="relative z-10 md:w-[22px] md:h-[22px]" />
                
                {/* Tooltip for hover — hidden on mobile */}
                <div className="absolute -top-10 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-200 bg-surface text-white text-xs font-semibold px-2 py-1 rounded shadow-lg whitespace-nowrap pointer-events-none hidden md:block">
                  {tab.label}
                </div>
              </button>
            )
          })}
        </div>
      </div>

    </div>
  )
}
