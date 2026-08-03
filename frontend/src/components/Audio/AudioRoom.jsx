import React, { useState, useRef } from 'react';
import { Mic, Square, Loader } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default function AudioRoom({ notebookId }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [messages, setMessages] = useState([{ role: 'assistant', content: 'Hello! I am SAGE, your audio tutor. Let\'s review your notes. When you are ready, click Start Speaking and ask a question or tell me what you want to study.' }]);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await sendAudioToBackend(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Microphone access is required to use the Audio Room.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const sendAudioToBackend = async (audioBlob) => {
    setIsProcessing(true);
    
    // Add a temporary user message
    const tempUserMsgId = Date.now();
    setMessages(prev => [...prev, { id: tempUserMsgId, role: 'user', content: '...' }]);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('is_quiz', isQuizMode);

      const response = await fetch(`http://127.0.0.1:8000/api/notebooks/${notebookId}/audio-tutor`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to process audio');
      }

      const data = await response.json();
      
      setMessages(prev => {
        const newMsgs = [...prev];
        const userMsgIndex = newMsgs.findIndex(m => m.id === tempUserMsgId);
        if (userMsgIndex !== -1) {
          newMsgs[userMsgIndex] = { role: 'user', content: data.user_transcript };
        }
        newMsgs.push({ role: 'assistant', content: data.ai_response });
        return newMsgs;
      });

      if (data.audio_base64) {
        const audio = new Audio(`data:audio/mp3;base64,${data.audio_base64}`);
        audio.onended = () => {
          setIsSpeaking(false);
        };
        audio.play().catch(e => console.error("Error playing audio", e));
      } else {
        // Fallback to SpeechSynthesis if no audio generated
        const utterance = new SpeechSynthesisUtterance(data.ai_response);
        window.speechSynthesis.speak(utterance);
      }

    } catch (error) {
      console.error("Error sending audio:", error);
      setMessages(prev => {
        const newMsgs = [...prev];
        const userMsgIndex = newMsgs.findIndex(m => m.id === tempUserMsgId);
        if (userMsgIndex !== -1) {
          newMsgs[userMsgIndex] = { role: 'user', content: 'Error processing audio. Please try speaking again.' };
        }
        return newMsgs;
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="audio-room content-scroll-area">
      <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%', gap: '1.5rem' }}>
        <div className="tool-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: isRecording ? 'rgba(239, 68, 68, 0.1)' : 'var(--card-bg)' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mic size={24} color={isRecording ? 'var(--error)' : 'var(--primary)'} />
              Socratic Audio Room
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Speak with SAGE to review your notes interactively.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 500 }}>
              <input 
                type="checkbox" 
                checked={isQuizMode} 
                onChange={(e) => {
                  setIsQuizMode(e.target.checked);
                  setMessages([{ 
                    role: 'assistant', 
                    content: e.target.checked ? "Welcome to Quiz Mode! I will test your knowledge. Press Start Speaking and say 'Start Quiz' when you are ready." : "Hello! I am SAGE, your audio tutor. Let's review your notes. When you are ready, click Start Speaking."
                  }]);
                }} 
              />
              Quiz Mode
            </label>
            {!isRecording ? (
              <button 
                onClick={startRecording} 
                disabled={isProcessing}
                className="btn-primary"
                style={{ background: 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Mic size={16} />
                Start Speaking
              </button>
            ) : (
              <button 
                onClick={stopRecording}
                className="btn-primary"
                style={{ background: 'var(--text-main)', color: 'var(--bg-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Square size={16} fill="currentColor" />
                Stop & Send
              </button>
            )}
          </div>
        </div>

        <div className="chat-area tool-card" style={{ flex: 1, overflowY: 'auto' }}>
          {messages.map((msg, i) => (
            <div key={i} className={`msg-bubble msg-${msg.role === 'user' ? 'user' : 'ai'}`}>
              <div className="prose">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          ))}
          {isProcessing && (
            <div className="msg-bubble msg-ai" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: 0.7 }}>
              <Loader size={16} className="spinner" />
              <span style={{ fontSize: '0.875rem' }}>SAGE is thinking...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
