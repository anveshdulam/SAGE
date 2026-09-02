import React, { useState } from 'react';
import { Tldraw } from 'tldraw';
import 'tldraw/tldraw.css';
import { ScanText, Loader2, CheckCircle2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';

export default function WhiteboardCanvas() {
  const { id } = useParams();
  const [editor, setEditor] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleProcessNotes = async () => {
    if (!editor) return;
    setProcessing(true);
    try {
      // Get all shape IDs in the current page
      const shapeIds = Array.from(editor.getCurrentPageShapeIds());
      if (shapeIds.length === 0) {
         toast.error("Canvas is empty. Draw something first!");
         setProcessing(false);
         return;
      }
      
      // Get SVG string
      const resultData = await editor.getSvgString(shapeIds, { padding: 10, background: true });
      if (!resultData || !resultData.svg) {
         toast.error("Error generating image.");
         setProcessing(false);
         return;
      }
      
      // Convert SVG to PNG Blob via Canvas for Tesseract
      const svgString = resultData.svg;
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgString)));
      
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 800;
      canvas.height = img.height || 600;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white'; // Solid background
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      
      // Get base64 data URL
      const base64Image = canvas.toDataURL('image/png');
      
      // Send to backend for Gemini Vision OCR
      const response = await fetch(`/api/notebooks/${id}/whiteboard-ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Image })
      });
      
      if (!response.ok) {
        throw new Error("Failed to process image");
      }
      
      const data = await response.json();
      const text = data.text || "";
      
      if (!text.trim()) {
        toast.error("No text detected. Try writing more clearly!");
        setProcessing(false);
        return;
      }

      setExtractedText(text);
      toast.success("Notes processed! Review and save them.");
    } catch (err) {
      console.error(err);
      toast.error("Error processing notes.");
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!extractedText.trim()) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/notebooks/${id}/ocr-chunk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: extractedText })
      });
      
      if (!res.ok) throw new Error("Failed to save OCR text to notebook");
      
      toast.success("Notes successfully added to your Notebook!");
      setExtractedText(""); // close panel on success
    } catch (err) {
      console.error(err);
      toast.error("Error saving notes.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ position: 'relative', width: '100%', height: '100%', paddingBottom: '80px', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
      <Tldraw onMount={setEditor} />
      
      <div style={{ position: 'absolute', top: '16px', left: '50%', transform: 'translateX(-50%)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
        <button 
          onClick={handleProcessNotes}
          className="btn-primary"
          style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
          disabled={processing}
        >
          {processing ? <Loader2 className="spinner" size={18} /> : <ScanText size={18} />}
          {processing ? 'Processing OCR...' : 'Process Notes (OCR)'}
        </button>
      </div>

      {extractedText && (
        <div className="absolute right-4 top-16 w-80 bg-surface/95 backdrop-blur-md border border-border rounded-xl shadow-[0_4px_30px_rgba(0,0,0,0.3)] p-4 z-[1000] flex flex-col gap-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-text-primary text-sm flex items-center gap-2">
              <ScanText size={16} className="text-primary" /> Extracted Notes
            </h3>
            <button 
              onClick={() => setExtractedText("")} 
              className="text-text-muted hover:text-text-primary p-1 rounded-md hover:bg-bg/50 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
          
          <p className="text-xs text-text-muted">Review and edit your extracted text before saving.</p>
          
          <textarea 
            value={extractedText}
            onChange={(e) => setExtractedText(e.target.value)}
            className="w-full h-48 bg-bg border border-border rounded-lg p-3 text-sm text-text-primary focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-none custom-scrollbar"
            placeholder="Edit extracted notes..."
          />
          
          <button 
            onClick={handleSaveNotes}
            disabled={isSaving}
            className="btn-primary w-full justify-center mt-1"
          >
            {isSaving ? <Loader2 size={16} className="spinner" /> : <CheckCircle2 size={16} />}
            {isSaving ? 'Saving...' : 'Save to Notebook'}
          </button>
        </div>
      )}
    </div>
  );
}
