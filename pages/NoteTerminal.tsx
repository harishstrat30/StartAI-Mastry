
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { StudentNote, Topic, Chapter } from '../types';

export const NoteTerminal: React.FC = () => {
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newNote, setNewNote] = useState({ content: '', tags: '', links: '', topic_id: '', chapter_id: '' });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (newNote.topic_id) {
      fetchChapters(newNote.topic_id);
    } else {
      setChapters([]);
      setNewNote(prev => ({ ...prev, chapter_id: '' }));
    }
  }, [newNote.topic_id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: nData, error: nError } = await supabase.from('student_notes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      const { data: tData, error: tError } = await supabase.from('topics')
        .select('*')
        .order('stage_id', { ascending: true })
        .order('sequence', { ascending: true });

      if (nError) console.error("Error fetching notes:", nError);
      if (tError) console.error("Error fetching topics:", tError);

      if (nData) setNotes(nData);
      if (tData) setTopics(tData);
    } catch (err) {
      console.error("Fetch Data failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChapters = async (topicId: string) => {
    const { data } = await supabase.from('chapters')
      .select('*')
      .eq('topic_id', topicId)
      .order('sequence', { ascending: true });
    setChapters(data || []);
  };

  const handleAddNote = async () => {
    const trimmedContent = newNote.content.trim();
    if (!trimmedContent) {
      alert("Please enter architectural insights before archiving.");
      return;
    }

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        alert("Authentication failed. Please re-log to synchronize identity.");
        return;
      }
      
      const tagsArray = newNote.tags.split(',').map(t => t.trim()).filter(t => t !== '');
      const linksArray = newNote.links.split(',').map(l => ({ title: 'Resource', url: l.trim() })).filter(l => l.url !== '');

      // Ensure foreign keys are strictly null if not selected
      const topicIdValue = (newNote.topic_id && newNote.topic_id !== "") ? newNote.topic_id : null;
      const chapterIdValue = (newNote.chapter_id && newNote.chapter_id !== "") ? newNote.chapter_id : null;

      const payload = {
        user_id: user.id,
        topic_id: topicIdValue,
        chapter_id: chapterIdValue,
        content: trimmedContent,
        tags: tagsArray,
        links: linksArray
      };

      const { error } = await supabase.from('student_notes').insert(payload);

      if (!error) {
        setNewNote({ content: '', tags: '', links: '', topic_id: '', chapter_id: '' });
        setIsAdding(false);
        await fetchData();
      } else {
        console.error("Archive Failed details:", error);
        alert(`Archive Failed: ${error.message}. If 'chapter_id' column is missing, please re-run the updated schema.sql in your Supabase dashboard.`);
      }
    } catch (err: any) {
      console.error("Exception during note archival:", err);
      alert("Internal system error during archival protocol.");
    }
  };

  const deleteNote = async (id: string) => {
    if (!confirm("Confirm memory purge? This action is irreversible.")) return;
    const { error } = await supabase.from('student_notes').delete().eq('id', id);
    if (!error) {
      fetchData();
    } else {
      alert("Purge failed: " + error.message);
    }
  };

  const toggleBookmark = async (note: StudentNote) => {
    const { error } = await supabase
      .from('student_notes')
      .update({ is_bookmarked: !note.is_bookmarked })
      .eq('id', note.id);
    if (!error) fetchData();
  };

  return (
    <div className="p-8 md:p-12 space-y-12 animate-in fade-in duration-700 max-w-6xl mx-auto">
      <header className="flex justify-between items-end border-b border-white/5 pb-8">
        <div>
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase">NEURAL <span className="text-indigo-400">NOTES</span></h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.3em] mt-2">Personal Knowledge Encryption Active</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="px-8 py-4 bg-white text-slate-950 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-indigo-400 transition-all shadow-xl shadow-indigo-500/10"
        >
          {isAdding ? 'Abort Log' : 'New Entry'}
        </button>
      </header>

      {isAdding && (
        <div className="glass-card p-10 rounded-[3rem] space-y-6 animate-in slide-in-from-top-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Linked Topic</label>
              <select 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500 transition-all"
                value={newNote.topic_id}
                onChange={e => setNewNote({...newNote, topic_id: e.target.value, chapter_id: ''})}
              >
                <option value="" className="bg-slate-900">General Insights</option>
                {topics.map(t => <option key={t.id} value={t.id} className="bg-slate-900">Stage {t.stage_id}: {t.title}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Specific Chapter</label>
              <select 
                disabled={!newNote.topic_id}
                className={`w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500 transition-all ${!newNote.topic_id ? 'opacity-30 cursor-not-allowed' : ''}`}
                value={newNote.chapter_id}
                onChange={e => setNewNote({...newNote, chapter_id: e.target.value})}
              >
                <option value="" className="bg-slate-900">Module-Wide Note</option>
                {chapters.map(c => <option key={c.id} value={c.id} className="bg-slate-900">{c.title}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Tags (Comma Separated)</label>
              <input 
                placeholder="Ex: API, Webhooks, Logic" 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-xs outline-none focus:border-indigo-500"
                value={newNote.tags}
                onChange={e => setNewNote({...newNote, tags: e.target.value})}
              />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Architectural Insights</label>
            <textarea 
              placeholder="Log your thinking process... 🧠" 
              rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-white text-sm outline-none focus:border-indigo-500"
              value={newNote.content}
              onChange={e => setNewNote({...newNote, content: e.target.value})}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Resource Links (URLs, comma separated)</label>
            <input 
              placeholder="https://docs.n8n.io/..." 
              className="bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-xs outline-none focus:border-indigo-500 w-full"
              value={newNote.links}
              onChange={e => setNewNote({...newNote, links: e.target.value})}
            />
          </div>

          <div className="flex justify-end pt-4">
            <button onClick={handleAddNote} className="px-12 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:scale-105 transition-all shadow-xl shadow-indigo-600/20">Archive Entry</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          <div className="col-span-full py-20 text-center">
             <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
             <div className="text-slate-600 font-black uppercase tracking-widest text-xs">Accessing memory core...</div>
          </div>
        ) : notes.length === 0 ? (
          <div className="col-span-full py-20 text-center text-slate-600 font-black uppercase tracking-widest text-xs opacity-50">Memory core empty. Initialize new entry.</div>
        ) : (
          notes.map(note => {
            const topic = topics.find(t => t.id === note.topic_id);
            return (
              <div key={note.id} className="glass-card p-8 rounded-[2.5rem] flex flex-col justify-between group h-full relative border border-white/5 hover:border-indigo-500/30 transition-all">
                <button 
                  onClick={() => toggleBookmark(note)}
                  className={`absolute top-6 right-6 p-2 rounded-xl border transition-all ${note.is_bookmarked ? 'bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-white/5 border-white/5 text-slate-600 hover:text-white'}`}
                >
                  <svg className="w-4 h-4" fill={note.is_bookmarked ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                </button>
                <div className="space-y-4">
                  <div className="flex justify-between items-start pr-10">
                    <span className="text-[8px] font-mono text-slate-600">{new Date(note.created_at).toLocaleString()}</span>
                    {topic && (
                      <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20">{topic.title}</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed font-medium whitespace-pre-wrap">{note.content}</p>
                  <div className="flex flex-wrap gap-2">
                    {note.tags.map(tag => (
                      <span key={tag} className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[8px] font-black uppercase tracking-widest">#{tag}</span>
                    ))}
                  </div>
                </div>
                <div className="mt-8 flex justify-between items-center border-t border-white/5 pt-6">
                  <div className="flex gap-2">
                    {note.links.map((link, i) => (
                      <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-white transition-colors" title={link.url}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                      </a>
                    ))}
                  </div>
                  <button onClick={() => deleteNote(note.id)} className="opacity-0 group-hover:opacity-100 text-slate-700 hover:text-rose-500 transition-all p-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
