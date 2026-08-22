import React, { useState } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { User, Palette, Database, LogOut, Check, Trash2, Brain } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [activeTab, setActiveTab] = useState('account');
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);
  const [socraticDefault, setSocraticDefault] = useState(
    localStorage.getItem('sage_socratic_default') === 'true'
  );

  const toggleSocratic = (e) => {
    const val = e.target.checked;
    setSocraticDefault(val);
    localStorage.setItem('sage_socratic_default', val ? 'true' : 'false');
    toast.success(`Socratic Tutor default set to ${val ? 'On' : 'Off'}`);
  };

  const executeWipeData = async () => {
    setShowWipeConfirm(false);
    try {
      await fetch(`/api/notebooks`, { method: 'DELETE' });
      toast.success('All notebooks deleted successfully.');
    } catch (err) {
      toast.error('Failed to wipe data.');
    }
  };

  return (
    <div className="animate-fade-in flex flex-col h-full w-full max-w-4xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
        <p className="text-text-muted">Manage your account, preferences, and data.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar Nav */}
        <div className="w-full md:w-64 flex flex-col gap-2">
          <button 
            onClick={() => setActiveTab('account')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'account' ? 'bg-[var(--sage-surface)] text-[var(--sage-primary)] border border-[var(--sage-border)]' : 'text-text-muted hover:bg-surface hover:text-white border border-transparent'}`}
          >
            <User size={18} /> Account
          </button>
          <button 
            onClick={() => setActiveTab('preferences')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'preferences' ? 'bg-[var(--sage-surface)] text-[var(--sage-primary)] border border-[var(--sage-border)]' : 'text-text-muted hover:bg-surface hover:text-white border border-transparent'}`}
          >
            <Palette size={18} /> Preferences
          </button>
          <button 
            onClick={() => setActiveTab('data')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${activeTab === 'data' ? 'bg-[var(--sage-surface)] text-[var(--sage-primary)] border border-[var(--sage-border)]' : 'text-text-muted hover:bg-surface hover:text-white border border-transparent'}`}
          >
            <Database size={18} /> Data Management
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {activeTab === 'account' && (
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><User className="text-emerald-400" /> Account Details</h2>
              <div className="flex items-center gap-4 mb-6">
                <img src={user?.imageUrl} alt="Profile" className="w-16 h-16 rounded-full border-2 border-emerald-500/30" />
                <div>
                  <p className="text-lg font-semibold text-white">{user?.fullName}</p>
                  <p className="text-text-muted">{user?.primaryEmailAddress?.emailAddress}</p>
                </div>
              </div>
              <div className="pt-6 border-t border-border">
                <button onClick={() => signOut()} className="btn-secondary text-rose-400 border-rose-500/30 hover:bg-rose-500/10 flex items-center gap-2">
                  <LogOut size={16} /> Sign Out
                </button>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><Palette className="text-emerald-400" /> App Preferences</h2>
              
              <div className="flex items-center justify-between p-4 bg-surface/50 rounded-xl border border-border">
                <div>
                  <h3 className="font-semibold text-white flex items-center gap-2"><Brain size={16} className="text-emerald-400" /> Default Socratic Tutor</h3>
                  <p className="text-sm text-text-muted mt-1">If enabled, SAGE will always default to asking guiding questions instead of giving direct answers.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={socraticDefault} onChange={toggleSocratic} className="sr-only peer" />
                  <div className="w-11 h-6 bg-surface peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><Database className="text-emerald-400" /> Data Management</h2>
              
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl">
                <h3 className="font-semibold text-rose-400 flex items-center gap-2 mb-2"><Trash2 size={16} /> Danger Zone</h3>
                <p className="text-sm text-rose-400/80 mb-4">Permanently delete all notebooks, chat history, and flashcard progress. This action cannot be undone.</p>
                <button onClick={() => setShowWipeConfirm(true)} className="btn-primary bg-rose-600 hover:bg-rose-700 border-none">
                  Wipe All Data
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showWipeConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-surface max-w-md w-full p-6 rounded-2xl border border-rose-500/30 shadow-2xl"
          >
            <h3 className="text-xl font-bold text-white mb-2">Wipe All Data?</h3>
            <p className="text-text-muted text-sm mb-6">
              Are you sure you want to delete ALL your notebooks and chat history? This action is permanent and cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setShowWipeConfirm(false)} 
                className="px-4 py-2 rounded-xl text-sm font-medium text-text-muted hover:bg-surface transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeWipeData} 
                className="px-5 py-2 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-lg shadow-rose-500/20"
              >
                Yes, Wipe Data
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
