import { useState, useRef } from 'react'
import { UploadCloud, File as FileIcon, CheckCircle, Loader2 } from 'lucide-react'
import { useUser } from '@clerk/clerk-react'
import toast from 'react-hot-toast'

export default function DropZone({ onUploadSuccess }) {
  const { user } = useUser()
  const [dragActive, setDragActive] = useState(false)
  const [status, setStatus] = useState('idle') // idle, uploading, processing, success, error
  const [file, setFile] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const inputRef = useRef(null)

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
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = async (uploadedFile) => {
    const filename = uploadedFile.name.toLowerCase()
    const isSupported = uploadedFile.type === 'application/pdf' || 
                        uploadedFile.type === 'text/markdown' || 
                        uploadedFile.type === 'text/plain' || 
                        filename.endsWith('.pdf') || 
                        filename.endsWith('.md') || 
                        filename.endsWith('.markdown') || 
                        filename.endsWith('.txt')
    if (!isSupported) {
      setErrorMsg('Please upload a valid PDF, Markdown (.md), or Text (.txt) file.')
      setStatus('error')
      return
    }
    setFile(uploadedFile)
    setStatus('uploading')
    setErrorMsg('')
    
    try {
      const title = uploadedFile.name.replace(/\.[^/.]+$/, '')
      
      // 1. Create Notebook
      const nbRes = await fetch('/api/notebooks/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, clerk_id: user?.id })
      })
      
      if (!nbRes.ok) throw new Error("Failed to create notebook")
      const nbData = await nbRes.json()
      const notebookId = nbData.notebook.id

      setStatus('processing')
      
      // 2. Upload and Process Document
      const formData = new FormData()
      formData.append('file', uploadedFile)

      const uploadRes = await fetch(`/api/notebooks/${notebookId}/upload`, {
        method: 'POST',
        body: formData
      })

      if (!uploadRes.ok) {
        const errData = await uploadRes.json()
        throw new Error(errData.detail || "Failed to process document")
      }

      setStatus('success')
      onUploadSuccess()
      
      setTimeout(() => {
        setStatus('idle')
        setFile(null)
      }, 2000)

    } catch (error) {
      console.error(error)
      setErrorMsg(error.message)
      setStatus('error')
    }
  }

  return (
    <div 
      className={`dropzone-container ${dragActive ? 'active' : ''} ${status !== 'idle' ? 'pointer-events-none' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => status === 'idle' && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.md,.markdown,.txt"
        style={{ display: 'none' }}
        onChange={handleChange}
      />

      {status === 'idle' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <UploadCloud className="dropzone-icon" />
          </div>
          <h3 className="dropzone-title text-gradient">Upload Document or Notes</h3>
          <p className="dropzone-desc">Drag and drop or click to select</p>
          <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>PDF, Markdown (.md), or TXT up to 30MB</p>
        </>
      )}

      {status === 'uploading' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FileIcon className="dropzone-icon" style={{ animation: 'pulse-glow 2s infinite' }} />
          </div>
          <h3 className="dropzone-title">Uploading {file?.name}...</h3>
          <p className="dropzone-desc">Creating notebook...</p>
        </>
      )}

      {status === 'processing' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Loader2 className="dropzone-icon" style={{ animation: 'rotate 2s linear infinite', color: 'var(--accent)' }} />
          </div>
          <h3 className="dropzone-title">Extracting Text & Generating Embeddings</h3>
          <p className="dropzone-desc">This might take a minute depending on the PDF size...</p>
        </>
      )}

      {status === 'success' && (
        <div className="animate-fade-in">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <CheckCircle className="dropzone-icon" style={{ color: 'var(--success)' }} />
          </div>
          <h3 className="dropzone-title text-gradient" style={{ color: 'var(--success)' }}>Notebook Created!</h3>
          <p className="dropzone-desc">Your AI is ready to chat.</p>
        </div>
      )}

      {status === 'error' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <FileIcon className="dropzone-icon" style={{ color: 'var(--error)' }} />
          </div>
          <h3 className="dropzone-title" style={{ color: 'var(--error)' }}>Upload Failed</h3>
          <p className="dropzone-desc">{errorMsg}</p>
          <button 
            className="btn-secondary"
            style={{ marginTop: '1.5rem' }}
            onClick={(e) => { e.stopPropagation(); setStatus('idle'); }}
          >
            Try Again
          </button>
        </>
      )}
    </div>
  )
}
