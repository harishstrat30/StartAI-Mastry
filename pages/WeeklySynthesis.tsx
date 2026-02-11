
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { WeeklyReflection } from '../types';

const FOCUS_AREAS = [
  { id: 'logic', label: 'Logic & Control Flow', icon: '⚡' },
  { id: 'api', label: 'API Integrations', icon: '🔌' },
  { id: 'business', label: 'Business Relevance', icon: '💼' },
  { id: 'debugging', label: 'Debugging & Scale', icon: '🐛' },
  { id: 'data', label: 'Data Manipulation', icon: '📊' },
];

export const WeeklySynthesis: React.FC = () => {
  const [reflections, setReflections] = useState<WeeklyReflection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    summary: '',
    strongest_learning: '',
    biggest_challenge: '',
    project_worked: '',
    project_failed: '',
    cohort_learning: '',
    confidence_score: 5,
    next_week_focus: 'logic',
    mentor_feedback: '',
  });

  useEffect(() => {
    fetchReflections();
  }, []);

  const fetchReflections = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('weekly_reflections')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) setReflections(data);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.summary) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('weekly_reflections').insert({
      user_id: user.id,
      ...formData
    });

    if (!error) {
      setFormData({
        summary: '',
        strongest_learning: '',
        biggest_challenge: '',
        project_worked: '',
        project_failed: '',
        cohort_learning: '',
        confidence_score: 5,
        next_week_focus: 'logic',
        mentor_feedback: '',
      });
      setIsAdding(false);
      fetchReflections();
    }
  };

  const deleteReflection = async (id: string) => {
    if (!confirm("Delete this weekly synthesis? History is important for growth.")) return;
    await supabase.from('weekly_reflections').delete().eq('id', id);
    fetchReflections();
  };

  return (
    <div className="p-8 md:p-12 space-y-12 animate-in fade-in duration-700 max-w-6xl mx-auto pb-40">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-white/5 pb-8">
        <div>
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase">WEEKLY <span className="text-purple-400">SYNTHESIS</span></h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.3em] mt-2 italic">Reflect, refine, and recalibrate your neural trajectory.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="px-10 py-4 bg-purple-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-purple-500 transition-all shadow-xl shadow-purple-500/20 active:scale-95"
          >
            Start Synthesis
          </button>
        )}
      </header>

      {isAdding && (
        <form onSubmit={handleSubmit} className="glass-card p-8 md:p-12 rounded-[3rem] space-y-12 animate-in slide-in-from-top-4 duration-500">
          <div className="space-y-4">
            <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-purple-500 pl-4">1. Neural Summary</h3>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
              Summarize your week in your own words. Why? This helps you see the "big picture" of your progress.
            </label>
            <textarea 
              required
              rows={4}
              placeholder="What did you achieve? How did your thinking evolve this week?" 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm outline-none focus:border-purple-500 transition-all resize-none"
              value={formData.summary}
              onChange={e => setFormData({...formData, summary: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-emerald-500 pl-4">2. Peak Learning</h3>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
                What was your strongest learning or improvement? Identification of strengths reinforces mastery.
              </label>
              <textarea 
                required
                rows={3}
                placeholder="What suddenly clicked at a deep level?" 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm outline-none focus:border-emerald-500 transition-all resize-none"
                value={formData.strongest_learning}
                onChange={e => setFormData({...formData, strongest_learning: e.target.value})}
              />
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-rose-500 pl-4">3. Biggest Friction</h3>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
                What was the biggest challenge faced this week? Naming the blocker is the first step to clearing it.
              </label>
              <textarea 
                required
                rows={3}
                placeholder="What felt like a brick wall? A specific node or business logic?" 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm outline-none focus:border-rose-500 transition-all resize-none"
                value={formData.biggest_challenge}
                onChange={e => setFormData({...formData, biggest_challenge: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-indigo-500 pl-4">4. Project Audit</h3>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Review your build efforts this week. Honest failure is better than safe mediocrity.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-2">What worked?</label>
                <textarea 
                  placeholder="Successful logic flows, verified data outputs..." 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-xs outline-none focus:border-indigo-500"
                  value={formData.project_worked}
                  onChange={e => setFormData({...formData, project_worked: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-2">What didn't?</label>
                <textarea 
                  placeholder="Failed deployments, rate limit crashes, logic loops..." 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-xs outline-none focus:border-rose-500"
                  value={formData.project_failed}
                  onChange={e => setFormData({...formData, project_failed: e.target.value})}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-cyan-500 pl-4">5. Network Learning</h3>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
              What did you learn from others this week? Cohort intelligence is a multiplier.
            </label>
            <textarea 
              rows={3}
              placeholder="A peer's approach to error handling? A faculty member's critique?" 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm outline-none focus:border-cyan-500 transition-all resize-none"
              value={formData.cohort_learning}
              onChange={e => setFormData({...formData, cohort_learning: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-yellow-500 pl-4">6. Confidence Check</h3>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
                Overall confidence compared to last week (1-10).
              </label>
              <div className="flex items-center gap-6 bg-white/5 p-6 rounded-2xl border border-white/10">
                <input 
                  type="range" min="1" max="10" 
                  className="flex-1 accent-yellow-500 h-2 bg-slate-800 rounded-full appearance-none cursor-pointer"
                  value={formData.confidence_score}
                  onChange={e => setFormData({...formData, confidence_score: parseInt(e.target.value)})}
                />
                <span className="text-3xl font-black text-yellow-500 w-12 text-center">{formData.confidence_score}</span>
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-white pl-4">7. Next Protocol Focus</h3>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
                What is your primary focus for next week?
              </label>
              <div className="grid grid-cols-2 gap-3">
                {FOCUS_AREAS.map(f => (
                  <button 
                    key={f.id}
                    type="button"
                    onClick={() => setFormData({...formData, next_week_focus: f.id})}
                    className={`flex items-center gap-2 p-3 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest ${formData.next_week_focus === f.id ? 'bg-white text-slate-950 border-white' : 'bg-white/5 border-white/10 text-slate-500 hover:text-white'}`}
                  >
                    <span>{f.icon}</span>
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-black text-white italic tracking-tight uppercase border-l-4 border-slate-500 pl-4">8. Mentor Direct Link</h3>
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-4">
              Open feedback for the program. What do you need more of?
            </label>
            <textarea 
              rows={3}
              placeholder="Be honest. We grow together." 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-sm outline-none focus:border-white transition-all resize-none italic"
              value={formData.mentor_feedback}
              onChange={e => setFormData({...formData, mentor_feedback: e.target.value})}
            />
          </div>

          <div className="flex justify-end gap-4 pt-6">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-8 py-4 bg-white/5 text-slate-500 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:text-white transition-all"
            >
              Cancel Synthesis
            </button>
            <button 
              type="submit"
              className="px-16 py-5 bg-purple-600 text-white rounded-[2rem] font-black uppercase tracking-[0.3em] text-[11px] hover:bg-purple-500 transition-all shadow-2xl shadow-purple-500/30 active:scale-95"
            >
              Transmit Synthesis
            </button>
          </div>
        </form>
      )}

      <div className="space-y-10">
        {loading ? (
          <div className="p-32 text-center opacity-30">
            <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[10px] font-black uppercase tracking-widest">Accessing Neural Archive...</p>
          </div>
        ) : reflections.length === 0 ? (
          <div className="p-32 text-center glass-card rounded-[3rem] border-dashed border-white/10 opacity-30">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] mb-4">No Synthesis Records Detected</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto italic">"Without reflection, we go blindly on our way, creating more unintended consequences, and failing to achieve anything useful."</p>
          </div>
        ) : (
          reflections.map(ref => (
            <div key={ref.id} className="glass-card p-10 rounded-[4rem] group hover:border-purple-500/20 transition-all space-y-8">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 bg-purple-600/10 rounded-3xl flex items-center justify-center text-3xl shadow-inner">📅</div>
                  <div>
                    <h3 className="text-xl font-black text-white italic tracking-tight">Week of {new Date(ref.created_at).toLocaleDateString()}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest">Confidence: {ref.confidence_score}/10</span>
                      <span className="w-1 h-1 rounded-full bg-slate-700"></span>
                      <span className="text-[9px] font-black text-cyan-400 uppercase tracking-widest">Focus: {FOCUS_AREAS.find(f => f.id === ref.next_week_focus)?.label}</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => deleteReflection(ref.id)} className="opacity-0 group-hover:opacity-100 p-3 text-slate-800 hover:text-rose-500 transition-all">
                   <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <SynthesisSection label="Neural Summary" content={ref.summary} color="purple" />
                  <div className="grid grid-cols-2 gap-6">
                    <SynthesisSection label="Peak Learning" content={ref.strongest_learning} color="emerald" mini />
                    <SynthesisSection label="Friction" content={ref.biggest_challenge} color="rose" mini />
                  </div>
                </div>
                <div className="space-y-6 bg-white/[0.02] p-8 rounded-[3rem] border border-white/5">
                  <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2">Build Audit & Cohort Signal</h4>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                       <span className="text-emerald-400 text-xs">✓</span>
                       <p className="text-[11px] text-slate-300 italic">{ref.project_worked || 'No project success logged.'}</p>
                    </div>
                    <div className="flex gap-4">
                       <span className="text-rose-400 text-xs">×</span>
                       <p className="text-[11px] text-slate-300 italic">{ref.project_failed || 'No project friction logged.'}</p>
                    </div>
                    <div className="pt-4 border-t border-white/5">
                       <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest block mb-1">Peer Insight</span>
                       <p className="text-[11px] text-slate-400 leading-relaxed">{ref.cohort_learning}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const SynthesisSection = ({ label, content, color, mini = false }: { label: string; content: string; color: string; mini?: boolean }) => {
  const colorMap: Record<string, string> = {
    purple: 'text-purple-400 border-purple-400/20 bg-purple-500/5',
    emerald: 'text-emerald-400 border-emerald-400/20 bg-emerald-500/5',
    rose: 'text-rose-400 border-rose-400/20 bg-rose-500/5',
    cyan: 'text-cyan-400 border-cyan-400/20 bg-cyan-500/5',
  };

  if (!content) return null;

  return (
    <div className={`space-y-2 ${mini ? 'flex-1' : ''}`}>
      <span className={`text-[9px] font-black uppercase tracking-widest ${colorMap[color].split(' ')[0]}`}>{label}</span>
      <p className={`text-slate-300 leading-relaxed font-medium ${mini ? 'text-xs' : 'text-sm'} break-words`}>{content}</p>
    </div>
  );
};
