import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Send, Sparkles, BookOpen, Brain, Mic, Settings, Lightbulb, MapPin, CheckCircle2, XCircle, ExternalLink, Edit3, PanelLeftClose, PanelLeftOpen, Trash2, FileText, ChevronLeft, ChevronRight, Copy, Download, Printer, Layers, PlayCircle, Loader2, GitGraph, Download as DownloadIcon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import MindMapCanvas from '../components/MindMap/MindMapCanvas'
import AudioRoom from '../components/Audio/AudioRoom'
import WhiteboardCanvas from '../components/Workflows/WhiteboardCanvas'
import NotesEditor from '../components/Workflows/NotesEditor'
import ChapterMasteryHeatmap from '../components/Syllabus/ChapterMasteryHeatmap'
import { useTheme } from '../context/ThemeContext'
import QuizResults from '../components/Quiz/QuizResults'
import toast from 'react-hot-toast'
import { useUser } from '@clerk/clerk-react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import Skeleton from '../components/Common/Skeleton'
import ErrorBoundary from '../components/Common/ErrorBoundary'
import mermaid from 'mermaid'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  suppressErrorRendering: true,
})

const MermaidGraph = ({ chart }) => {
  const containerRef = useRef(null)
  const [error, setError] = useState(null)
  const [attemptedChart, setAttemptedChart] = useState(chart)

  useEffect(() => {
    if (containerRef.current && chart) {
      setError(null)
      // Fix common LLM unicode arrow hallucinations and non-breaking spaces that break Mermaid
      const safeChart = chart.replace(/⟶/g, '-->').replace(/→/g, '-->').replace(/—>/g, '-->').replace(/\u00A0/g, ' ')
      setAttemptedChart(safeChart)
      
      mermaid.render(`mermaid-${Math.random().toString(36).substring(7)}`, safeChart)
        .then((result) => {
          containerRef.current.innerHTML = result.svg
        })
        .catch((e) => {
          console.error('Mermaid render error:', e)
          setError(e.message || String(e))
        })
    }
  }, [chart])

  if (error) {
    return (
      <div className="my-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg overflow-x-auto text-sm text-red-200">
        <p className="font-semibold mb-2">Could not render graph. Error: {error}</p>
        <pre><code>{attemptedChart}</code></pre>
      </div>
    )
  }

  return <div ref={containerRef} className="my-4 overflow-x-auto bg-surface p-4 rounded-lg flex justify-center" />
}

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

export default function Notebook() {
  const { id } = useParams()
  const { user } = useUser()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [activeTab, setActiveTab] = useState('chat')
  const [isContextCollapsed, setIsContextCollapsed] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  )
  const messagesEndRef = useRef(null)

  const [pdfUrl, setPdfUrl] = useState(null)
  const [pdfSources, setPdfSources] = useState([])
  const [selectedSource, setSelectedSource] = useState(null)
  const [sourceTextContent, setSourceTextContent] = useState(null)
  const [numPages, setNumPages] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [mobileTab, setMobileTab] = useState('tools')

  const [summary, setSummary] = useState(null)
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false)
  const [userRequirements, setUserRequirements] = useState('')
  const summaryRef = useRef(null)
  const [complexity, setComplexity] = useState('College')

  const [quizzes, setQuizzes] = useState([])
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false)
  const [quizDifficulty, setQuizDifficulty] = useState('Medium')
  const [numQuestions, setNumQuestions] = useState(5)
  const [userAnswers, setUserAnswers] = useState({})
  const [quizResults, setQuizResults] = useState(null)

  const [socraticMode, setSocraticMode] = useState(false)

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

  useEffect(() => {
    const fetchSources = async () => {
      setPdfLoading(true)
      try {
        const res = await fetch(`/api/notebooks/${id}/sources`)
        const data = await res.json()
        if (data.sources && data.sources.length > 0) {
          setPdfSources(data.sources)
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
          const saved = localStorage.getItem(`sage_chat_${id}`)
          if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed) && parsed.length > 0) setMessages(parsed)
          }
        }
      } catch (err) {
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

  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem(`sage_chat_${id}`, JSON.stringify(messages))
      } catch (err) {
        console.warn('Failed to save chat to localStorage:', err)
      }
    }
  }, [messages, id])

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
        body: JSON.stringify({ answers: answersArray, clerk_id: user?.id })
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
        body: JSON.stringify({ 
          complexity_level: complexity,
          user_requirements: userRequirements 
        })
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
      const response = await fetch('http://localhost:8000/api/v1/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: input, 
          notebook_id: id,
          socratic_mode: socraticMode,
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.content }))
        })
      })

      if (!response.body) throw new Error("No response body")

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''
      
      setMessages(prev => {
        const newMsgs = [...prev]
        const lastIndex = newMsgs.length - 1
        newMsgs[lastIndex] = { ...newMsgs[lastIndex], statuses: ["Connecting..."] }
        return newMsgs
      })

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
              if (data.type === 'status') {
                setMessages(prev => {
                  const newMsgs = [...prev]
                  const lastIndex = newMsgs.length - 1
                  const currentStatuses = newMsgs[lastIndex].statuses || []
                  newMsgs[lastIndex] = { ...newMsgs[lastIndex], statuses: [...currentStatuses, data.content] }
                  return newMsgs
                })
              } else if (data.type === 'citations') {
                setMessages(prev => {
                  const newMsgs = [...prev]
                  const lastIndex = newMsgs.length - 1
                  newMsgs[newMsgs.length - 1].citations = data.citations
                  return newMsgs
                })
              } else if (data.type === 'text') {
                const textChunk = data.content.replace(/\\n/g, '\n')
                setMessages(prev => {
                  const newMsgs = [...prev]
                  newMsgs[newMsgs.length - 1].content += textChunk
                  return newMsgs
                })
              } else if (data.type === 'error') {
                console.error("Server Error:", data.content)
                toast.error('Server error: ' + data.content)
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

  const handleDownloadSummary = async () => {
    if (!summary || !summaryRef.current) return;
    try {
      const canvas = await html2canvas(summaryRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`SAGE_Summary.pdf`);
      toast.success('Summary exported as PDF!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export PDF');
    }
  };

  return (
    <div className="flex h-full w-full relative overflow-hidden bg-background font-sans">
      
      <div className="md:hidden absolute top-0 left-0 right-0 z-50 flex p-2 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="flex bg-surface p-1 rounded-lg w-full">
          <button 
            onClick={() => setMobileTab('document')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${mobileTab === 'document' ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text-primary'}`}
          >
            Document
          </button>
          <button 
            onClick={() => setMobileTab('tools')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${mobileTab === 'tools' ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text-primary'}`}
          >
            AI Tools
          </button>
        </div>
      </div>

      <AnimatePresence>
        {(!isContextCollapsed || mobileTab === 'document') && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: typeof window !== 'undefined' && window.innerWidth < 768 ? '100%' : 380, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className={`h-full border-r border-border bg-surface/50 flex-col shrink-0 overflow-hidden relative ${mobileTab === 'document' ? 'flex pt-14' : 'hidden'} md:flex md:pt-0`}
          >
            <div className="p-4 flex justify-between items-center border-b border-border">
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <FileText size={16} className="text-emerald-400" /> 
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

            {pdfSources.length > 0 && (
              <div className="p-3 border-t border-border bg-surface/60">
                <p className="text-xs text-text-muted uppercase font-semibold mb-2">Sources</p>
                <div className="flex flex-col gap-1">
                  {pdfSources.filter(s => s.filename !== 'Study Notes').map(src => (
                    <button
                      key={src.id}
                      onClick={() => loadSourceContent(src)}
                      className={`flex items-center gap-2 text-xs py-1 px-2 rounded-lg transition-colors text-left w-full cursor-pointer ${
                        selectedSource?.id === src.id ? 'bg-[var(--sage-surface-hover)] text-[var(--sage-primary)] font-medium border border-[var(--sage-border)]' : 'text-[var(--sage-text-muted)] hover:text-white hover:bg-[var(--sage-surface)]'
                      }`}
                    >
                      <FileText size={12} className="text-emerald-400 shrink-0" />
                      <span className="truncate">{src.filename}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`flex-1 relative flex-col h-full min-w-0 bg-background ${mobileTab === 'tools' ? 'flex pt-14' : 'hidden'} md:flex md:pt-0`}>
        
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
                        {msg.statuses && msg.statuses.length > 0 && (
                          <div className="mb-4 text-xs font-mono bg-surface/50 p-3 rounded-lg border border-border/50">
                            <div className="flex items-center gap-2 text-text-muted mb-2 font-sans font-semibold uppercase tracking-wider">
                              <Sparkles size={12} className="text-emerald-400" />
                              <span>Thought Process</span>
                            </div>
                            <ul className="flex flex-col gap-1 text-text-muted">
                              {msg.statuses.map((status, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                  {idx === msg.statuses.length - 1 && isTyping && msg.content === '' ? (
                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-primary)] animate-pulse" />
                                  ) : (
                                    <span className="w-1 h-1 rounded-full bg-border" />
                                  )}
                                  <span className={idx === msg.statuses.length - 1 && isTyping && msg.content === '' ? "text-[var(--sage-primary)] font-medium" : ""}>
                                    {status}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.role === 'assistant' && msg.content === '' && isTyping && (!msg.statuses || msg.statuses.length === 0) && i === messages.length - 1 && (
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
                <div className="flex flex-col items-center justify-center p-8 bg-surface border border-border rounded-xl">
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.5rem' }}>Generate Study Summary</h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', textAlign: 'center', maxWidth: '400px' }}>
                    SAGE will analyze all uploaded documents and generate a comprehensive study guide tailored to your requirements.
                  </p>
                  
                  <textarea
                    value={userRequirements}
                    onChange={(e) => setUserRequirements(e.target.value)}
                    placeholder="Any specific requirements? (e.g. 'Focus heavily on chapter 3, include a Mermaid graph of the chemical reaction, and add dynamic images')"
                    className="w-full max-w-lg mb-4 p-3 bg-background border border-border rounded-lg text-text-primary text-sm min-h-[100px] resize-y"
                  />

                  <div className="flex gap-4">
                    <button onClick={generateSummary} disabled={isGeneratingSummary} className="btn-primary" style={{ width: 'fit-content' }} aria-label="Generate study summary">
                      {isGeneratingSummary && <Settings size={18} className="spinner mr-2" />}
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
                    <div className="flex justify-end gap-2 mb-4">
                      <button onClick={handleCopySummary} className="p-2 bg-[var(--sage-surface)] hover:bg-[var(--sage-surface-hover)] text-[var(--sage-text-primary)] hover:text-[var(--sage-primary)] rounded-lg transition-colors border border-[var(--sage-border)]" aria-label="Copy to clipboard">
                        <Copy size={18} />
                      </button>
                      <button onClick={handleDownloadSummary} className="p-2 bg-[var(--sage-surface)] hover:bg-[var(--sage-surface-hover)] text-[var(--sage-text-primary)] hover:text-[var(--sage-primary)] rounded-lg transition-colors border border-[var(--sage-border)]" aria-label="Download as PDF">
                        <DownloadIcon size={18} />
                      </button>
                    </div>
                    
                    <div ref={summaryRef} className="prose prose-invert max-w-none p-6 bg-surface/30 rounded-xl border border-border">
                      <ReactMarkdown 
                        children={(() => {
                          if (!summary) return summary;
                          let processed = summary;
                          
                          // 1. Fix unencoded pollinations.ai URLs before markdown parsing breaks them on spaces
                          // Matches ![alt](https://image.pollinations.ai/prompt/some prompt?...)
                          processed = processed.replace(/!\[([^\]]*)\]\((https:\/\/image\.pollinations\.ai\/prompt\/[^)]+)\)/g, (match, alt, url) => {
                            const parts = url.split('/prompt/');
                            if (parts.length === 2) {
                              return `![${alt}](${parts[0]}/prompt/${encodeURIComponent(parts[1])})`;
                            }
                            return match;
                          });

                          // 2. Fix common LLM unicode arrow hallucinations that break Mermaid
                          // Replaces ⟶, →, —, and − arrows with standard -->
                          processed = processed.replace(/⟶/g, '-->')
                                               .replace(/→/g, '-->')
                                               .replace(/—>/g, '-->')
                                               .replace(/−>/g, '-->');
                                               
                          return processed;
                        })()}
                        remarkPlugins={[remarkGfm, remarkMath]} 
                        rehypePlugins={[rehypeKatex]}
                        components={{
                          img({node, src, alt, ...props}) {
                            // Fix unencoded URLs from the LLM
                            let safeSrc = src || '';
                            if (safeSrc.includes('pollinations.ai') && safeSrc.includes(' ')) {
                              // Encode everything after /prompt/
                              const parts = safeSrc.split('/prompt/');
                              if (parts.length === 2) {
                                safeSrc = parts[0] + '/prompt/' + encodeURIComponent(parts[1]);
                              }
                            }
                            return <img src={safeSrc} alt={alt} className="rounded-lg max-w-full my-4 border border-border shadow-md" {...props} />
                          },
                          code({node, inline, className, children, ...props}) {
                            const match = /language-(\w+)/.exec(className || '')
                            if (!inline && match && match[1] === 'mermaid') {
                              return <MermaidGraph chart={String(children).replace(/\n$/, '')} />
                            }
                            return <code className={className} {...props}>{children}</code>
                          }
                        }}
                      />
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
                className={`relative flex items-center justify-center h-10 w-10 md:h-12 md:w-12 rounded-xl transition-colors duration-200 group shrink-0 ${isActive ? 'text-emerald-400' : 'text-text-muted hover:text-slate-200 hover:bg-surface'}`}
                role="tab"
                aria-selected={isActive}
                aria-label={tab.label}
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeDockIndicator"
                    className="absolute inset-0 bg-emerald-500/10 border border-emerald-500/20 rounded-xl"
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
