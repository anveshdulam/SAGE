import React, { useState, useEffect } from 'react';
import { Save, Loader2, CheckCircle2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function NotesEditor({ notebookId }) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch initial notes
    const fetchNotes = async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/notebooks/${notebookId}`);
        if (res.ok) {
          const data = await res.json();
          setNotes(data.notebook.notes || "");
        }
      } catch (err) {
        console.error("Failed to load notes", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchNotes();
  }, [notebookId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`http://localhost:8000/api/notebooks/${notebookId}/notes`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notes })
      });
      
      if (res.ok) {
        toast.success("Saved successfully!");
      } else {
        toast.error("Error saving notes.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error saving notes.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <Loader2 className="spinner" size={24} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 150px)', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Study Notes</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>

          <button 
            onClick={handleSave} 
            className="btn-primary" 
            disabled={saving}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {saving ? <Loader2 size={16} className="spinner" /> : <Save size={16} />}
            {saving ? 'Saving...' : 'Save & Sync AI'}
          </button>
        </div>
      </div>
      
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Edit your master study notes below. Any text extracted from the Whiteboard will automatically appear here. Click "Save & Sync AI" to update the AI's context.
      </p>
      
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        style={{
          flex: 1,
          width: '100%',
          padding: '1rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          background: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          fontSize: '1rem',
          lineHeight: '1.6',
          fontFamily: 'inherit',
          resize: 'none',
          outline: 'none'
        }}
        placeholder="Type your notes here... (Markdown supported by AI)"
      />
    </div>
  );
}
