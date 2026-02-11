
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { DailyJournal } from '../types';

const MOODS = [
  { id: 'energized', label: 'Energized', icon: '⚡', color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  { id: 'okay', label: 'Okay', icon: '👍', color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  { id: 'neutral', label: 'Neutral', icon: '😐', color: 'text-slate-400', bg: 'bg-slate-400/10' },
  { id: 'confused', label: 'Confused', icon: '😵‍💫', color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
  { id: 'overwhelmed', label: 'Overwhelmed', icon: '🌊', color: 'text-rose-400', bg: 'bg-rose-400/10' },
];

export const LearningJournal: React.FC = () => {
  const [journals, setJournals] = useState<DailyJournal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    mood: 'okay',
    learned_today: '',
    concept_clicked: '',
    difficulty_point: '',
    interesting_point: '',
    build_activity: '',
    next_step: '',
  });

  useEffect(() => {
    fetchJournals();
  }, []);

  const fetchJournals = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('daily_journals')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setJournals(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.learned_today) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('daily_journals').insert({
      user_id: user.id,
      ...formData
    });

    if (!error) {
      setFormData({
        mood: 'okay',
        learned_today: '',
        concept_clicked: '',
        difficulty_point: '',
        interesting_point: '',
        build_activity: '',
        next_step: '',
      });
      setIsAdding(false);
      fetchJournals();
    }
  };

  const deleteEntry = async (id: string) => {
    if (!confirm("Terminate neural log entry?")) return;
    await supabase.from('daily_journals').delete().eq('id', id);
    fetchJournals();
  };

  return (
    <div className="p-8 md:p-12 space-y-12 animate-in fade-in duration-700 max-w-6xl mx-auto pb-40">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-white/5 pb-8">
        <div>
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase">NEURAL <span className="text-indigo-400">SYNC</span></h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.3em] mt-2 italic">Growth over perfection. Log your daily iteration.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-500/20 active:scale-95"
          >
            Initialize Log
          </button>
        )}
      </header>

      {isAdding && (
        <form onSubmit={handleSubmit} className="glass-card p-8 md:p-12 rounded-[3rem] space-y-10 animate-in slide-in-from-top-4 duration-500">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Current Neural State (Mood)</label>
            <div className="flex flex-wrap gap-4">
              {MOODS.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFormData({...formData, mood: m.id})}
                  className={`flex items-center gap-3 px-6 py-4 rounded-2xl border transition-all ${formData.mood === m.id ? `${m.bg} border-${m.id}-400/50 scale-105 shadow-lg` : 'bg-white/5 border-white/5 opacity-50 hover:opacity-100'}`}
                >
                  <span className="text-xl">{m.icon}</span>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${m.color}`}>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                Mission Insights <span className="text-indigo-400 italic">Today's Focus</span>
              </label>
              <textarea 
                required
                placeholder="Briefly: What nodes did you chain or concepts did you explore?" 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-indigo-500 transition-all resize-none"
                value={formData.learned_today}
                onChange={e => setFormData({...formData, learned_today: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Keep it high-level. What's the main takeaway?</p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                The "Aha!" Moment <span className="text-emerald-400 italic">One thing that clicked</span>
              </label>
              <textarea 
                placeholder="What suddenly made sense? A specific logic flow or node behavior?" 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-emerald-500 transition-all resize-none"
                value={formData.concept_clicked}
                onChange={e => setFormData({...formData, concept_clicked: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Celebrate the small wins of understanding.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                Friction Point <span className="text-rose-400 italic">One thing that felt difficult</span>
              </label>
              <textarea 
                placeholder="What caused a deadlock? Confusion is where growth happens." 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-rose-500 transition-all resize-none"
                value={formData.difficulty_point}
                onChange={e => setFormData({...formData, difficulty_point: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Normalize the struggle. What node fought you?</p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                Neural Spark <span className="text-cyan-400 italic">One thing exciting</span>
              </label>
              <textarea 
                placeholder="What felt cool to see working? A potential use case you imagined?" 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-cyan-500 transition-all resize-none"
                value={formData.interesting_point}
                onChange={e => setFormData({...formData, interesting_point: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Follow the dopamine. What's fun about n8n today?</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                Build Activity <span className="text-indigo-400 italic">What did you try/build?</span>
              </label>
              <textarea 
                placeholder="Even if it failed: Describe the workflow you experimented with." 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-indigo-500 transition-all resize-none"
                value={formData.build_activity}
                onChange={e => setFormData({...formData, build_activity: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Bias toward action. Proof of work.</p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2 flex items-center gap-2">
                Next Sequence <span className="text-white italic">Small next step</span>
              </label>
              <textarea 
                placeholder="What's one tiny thing you'll try tomorrow to break through?" 
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-white transition-all resize-none"
                value={formData.next_step}
                onChange={e => setFormData({...formData, next_step: e.target.value})}
              />
              <p className="text-[9px] text-slate-600 italic ml-2">Don't plan a mountain. Plan a single node.</p>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-6">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-8 py-4 bg-white/5 text-slate-500 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:text-white transition-all"
            >
              Discard Log
            </button>
            <button 
              type="submit"
              className="px-12 py-4 bg-white text-slate-950 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-indigo-400 transition-all shadow-xl active:scale-95"
            >
              Transmit Reflection
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {loading ? (
          <div className="col-span-full py-20 text-center opacity-30">
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[10px] font-black uppercase tracking-widest">Accessing Neural Archives...</p>
          </div>
        ) : journals.length === 0 ? (
          <div className="col-span-full py-20 text-center opacity-30 glass-card rounded-[3rem] border-dashed border-white/10">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] mb-4">No Neural History Detected</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto italic">"The best architects aren't the ones who never fail, but the ones who reflect on why they did."</p>
          </div>
        ) : (
          journals.map(log => {
            const mood = MOODS.find(m => m.id === log.mood) || MOODS[1];
            return (
              <div key={log.id} className="glass-card p-8 rounded-[3rem] group hover:border-indigo-500/30 transition-all flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 ${mood.bg} rounded-xl flex items-center justify-center text-xl`}>{mood.icon}</div>
                      <div>
                        <div className="text-[9px] text-slate-600 font-mono italic">{new Date(log.created_at).toLocaleDateString()} @ {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div className={`text-[10px] font-black uppercase tracking-widest ${mood.color}`}>{mood.label} State</div>
                      </div>
                    </div>
                    <button onClick={() => deleteEntry(log.id)} className="opacity-0 group-hover:opacity-100 p-2 text-slate-800 hover:text-rose-500 transition-all">
                       <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>

                  <div className="space-y-4">
                    <LogSection label="Learned Today" content={log.learned_today} color="indigo" />
                    <div className="grid grid-cols-2 gap-4">
                      <LogSection label="Click" content={log.concept_clicked} color="emerald" mini />
                      <LogSection label="Spark" content={log.interesting_point} color="cyan" mini />
                    </div>
                    <LogSection label="Friction" content={log.difficulty_point} color="rose" />
                    <LogSection label="Build Progress" content={log.build_activity} color="indigo" />
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center">
                      <svg className="w-3 h-3 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                    </div>
                    <span className="text-[9px] font-black text-white uppercase tracking-widest">Next Protocol:</span>
                    <span className="text-[9px] text-slate-400 font-medium italic truncate max-w-[150px]">{log.next_step}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const LogSection = ({ label, content, color, mini = false }: { label: string; content: string; color: string; mini?: boolean }) => {
  if (!content) return null;
  
  const colorMap: Record<string, string> = {
    indigo: 'text-indigo-400 border-indigo-400/20 bg-indigo-500/5',
    emerald: 'text-emerald-400 border-emerald-400/20 bg-emerald-500/5',
    rose: 'text-rose-400 border-rose-400/20 bg-rose-500/5',
    cyan: 'text-cyan-400 border-cyan-400/20 bg-cyan-500/5',
  };

  return (
    <div className={`space-y-1.5 ${mini ? 'flex-1' : ''}`}>
      <span className={`text-[8px] font-black uppercase tracking-widest ${colorMap[color].split(' ')[0]}`}>{label}</span>
      <p className={`text-slate-300 leading-relaxed font-medium ${mini ? 'text-[11px]' : 'text-xs'} break-words line-clamp-4`}>{content}</p>
    </div>
  );
};
