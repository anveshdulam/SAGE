import React, { useState } from 'react';
import { Tldraw } from 'tldraw';
import 'tldraw/tldraw.css';
import Tesseract from 'tesseract.js';
import { ScanText, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';

export default function WhiteboardCanvas() {
  const { id } = useParams();
  const [editor, setEditor] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleProcessNotes = async () => {
    if (!editor) return;
    setProcessing(true);
    setResult(null);
    try {
      // Get all shape IDs in the current page
      const shapeIds = Array.from(editor.getCurrentPageShapeIds());
      if (shapeIds.length === 0) {
         setResult("Canvas is empty. Draw something first!");
         setProcessing(false);
         return;
      }
      
      // Get SVG string
      const resultData = await editor.getSvgString(shapeIds, { padding: 10, background: true });
      if (!resultData || !resultData.svg) {
         setResult("Error generating image.");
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
      ctx.fillStyle = 'white'; // Tesseract needs contrast
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      
      // Perform OCR
      const { data: { text } } = await Tesseract.recognize(blob, 'eng');
      
      if (!text.trim()) {
        toast.error("No text detected. Try writing more clearly!");
        setProcessing(false);
        return;
      }

      // Send to backend to store as a chunk for this notebook
      const res = await fetch(`/api/notebooks/${id}/ocr-chunk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      
      if (!res.ok) throw new Error("Failed to save OCR text to notebook");
      
      toast.success("Notes processed and added to the Study Notes tab!");
    } catch (err) {
      console.error(err);
      toast.error("Error processing notes.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ position: 'relative', width: '100%', height: 'calc(100vh - 150px)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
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
    </div>
  );
}
