
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Profile, DailyJournal, WeeklyReflection } from '../types';
import { PowerBar } from '../components/PowerBar';

interface StudentDossierProps {
  student: Profile;
  onClose: () => void;
}

export const StudentDossier: React.FC<StudentDossierProps> = ({ student, onClose }) => {
  const [dailyLogs, setDailyLogs] = useState<DailyJournal[]>([]);
  const [weeklyLogs, setWeeklyLogs] = useState<WeeklyReflection[]>([]);
  const [internshipDate, setInternshipDate] = useState(student.internship_start_date || '');
  const [loading, setLoading] = useState(true);
  const [savingDate, setSavingDate] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, [student.id]);

  const fetchLogs = async () => {
    setLoading(true);
    const [dRes, wRes] = await Promise.all([
      supabase.from('daily_journals').select('*').eq('user_id', student.id).order('created_at', { ascending: false }),
      supabase.from('weekly_reflections').select('*').eq('user_id', student.id).order('created_at', { ascending: false })
    ]);
    setDailyLogs(dRes.data || []);
    setWeeklyLogs(wRes.data || []);
    setLoading(false);
  };

  const updateInternshipDate = async () => {
    setSavingDate(true);
    const { error } = await supabase
      .from('profiles')
      .update({ internship_start_date: internshipDate })
      .eq('id', student.id);
    
    if (error) alert("Sync failed: " + error.message);
    else alert("Internship schedule locked.");
    setSavingDate(false);
  };

  // Activity map for calendar
  const activityMap = new Map();
  dailyLogs.forEach(log => {
    const d = new Date(log.created_at).toDateString();
    activityMap.set(d, { ...(activityMap.get(d) || {}), daily: true });
  });
  weeklyLogs.forEach(log => {
    const d = new Date(log.created_at).toDateString();
    activityMap.set(d, { ...(activityMap.get(d) || {}), weekly: true });
  });

  return (
    <div className="min-h-screen p-8 bg-[#020617] text-white animate-in fade-in zoom-in-95 duration-500">
      <div className="max-w-7xl mx-auto space-y-12 pb-32">
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 border-b border-white/5 pb-10">
          <div className="flex items-center gap-6">
            <button onClick={onClose} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 text-white transition-all border border-white/5">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="flex items-center gap-6">
              <img src={student.avatar_url || `https://i.pravatar.cc/150?u=${student.id}`} className="w-20 h-20 rounded-[2rem] border-2 border-indigo-500 shadow-xl" alt="" />
              <div>
                <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Architect Dossier: {student.id.split('-')[0]}</div>
                <h1 className="text-4xl font-black tracking-tight">{student.full_name}</h1>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-3 py-1 rounded-full border border-indigo-500/20 font-black uppercase">Sector {student.current_stage}</span>
                  <span className="text-[10px] text-slate-500 font-mono italic">Archived {new Date(student.created_at || Date.now()).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-3xl border border-white/5 flex flex-col gap-2 min-w-[300px]">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Internship Initialization</label>
            <div className="flex gap-2">
              <input 
                type="date" 
                value={internshipDate} 
                onChange={e => setInternshipDate(e.target.value)}
                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-indigo-500"
              />
              <button 
                onClick={updateInternshipDate}
                disabled={savingDate}
                className="px-4 py-2 bg-indigo-600 rounded-xl text-[10px] font-black uppercase hover:bg-indigo-500 transition-all disabled:opacity-30"
              >
                {savingDate ? '...' : 'Lock'}
              </button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-4 space-y-10">
            <PowerBar data={student.power_data} />
            
            <section className="glass-card p-8 rounded-[2.5rem] space-y-6">
              <h2 className="text-[10px] font-black text-white uppercase tracking-widest border-b border-white/5 pb-4">Neural Activity Calendar</h2>
              <NeuralCalendar activityMap={activityMap} />
              <div className="flex gap-4 pt-4">
                <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]"></div><span className="text-[8px] uppercase font-black text-slate-500">Daily Reflection</span></div>
                <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.6)]"></div><span className="text-[8px] uppercase font-black text-slate-500">Weekly Synthesis</span></div>
              </div>
            </section>
          </aside>

          <main className="lg:col-span-8 space-y-12">
            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-black italic uppercase tracking-tight text-white">Daily Neural Syncs</h2>
                <span className="text-[10px] font-black text-slate-500">{dailyLogs.length} Records</span>
              </div>
              <div className="space-y-6 max-h-[500px] overflow-y-auto custom-scrollbar pr-4">
                {dailyLogs.length === 0 ? (
                  <div className="p-20 text-center opacity-30 border-2 border-dashed border-white/5 rounded-[3rem] text-[10px] font-black uppercase">No records detected.</div>
                ) : (
                  dailyLogs.map(log => (
                    <div key={log.id} className="glass-card p-6 rounded-3xl border border-white/5 space-y-4 hover:border-indigo-500/20 transition-all">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                           <span className="text-xl">{(MOOD_ICONS as any)[log.mood] || '😐'}</span>
                           <span className="text-[10px] font-black text-slate-600 font-mono">{new Date(log.created_at).toLocaleDateString()}</span>
                        </div>
                        <span className="text-[8px] font-black uppercase text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded tracking-widest">Daily log</span>
                      </div>
                      <p className="text-xs text-slate-300 italic leading-relaxed">"{log.learned_today}"</p>
                      <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                        <div>
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Clicked</span>
                          <p className="text-[10px] text-slate-400 truncate">{log.concept_clicked}</p>
                        </div>
                        <div>
                          <span className="text-[8px] font-black text-rose-500/50 uppercase tracking-widest block mb-1">Challenge</span>
                          <p className="text-[10px] text-slate-400 truncate">{log.difficulty_point}</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-black italic uppercase tracking-tight text-purple-400">Weekly Synthesis Archives</h2>
                <span className="text-[10px] font-black text-slate-500">{weeklyLogs.length} Records</span>
              </div>
              <div className="space-y-8">
                {weeklyLogs.length === 0 ? (
                  <div className="p-20 text-center opacity-30 border-2 border-dashed border-white/5 rounded-[3rem] text-[10px] font-black uppercase">No syntheses logged.</div>
                ) : (
                  weeklyLogs.map(log => (
                    <div key={log.id} className="glass-card p-8 rounded-[3rem] border border-purple-500/10 space-y-6">
                      <div className="flex justify-between items-center border-b border-white/5 pb-4">
                         <span className="text-[10px] font-black text-slate-600 font-mono">Week of {new Date(log.created_at).toLocaleDateString()}</span>
                         <span className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em]">Confidence: {log.confidence_score}/10</span>
                      </div>
                      <div className="space-y-4">
                         <div className="space-y-2">
                           <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">Summary Arc</span>
                           <p className="text-xs text-slate-300 leading-relaxed font-medium">{log.summary}</p>
                         </div>
                         <div className="grid grid-cols-2 gap-8 pt-4">
                            <div className="space-y-2">
                              <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest">Strongest Learning</span>
                              <p className="text-xs text-slate-400 italic">{log.strongest_learning}</p>
                            </div>
                            <div className="space-y-2">
                              <span className="text-[8px] font-black text-rose-400 uppercase tracking-widest">Biggest friction</span>
                              <p className="text-xs text-slate-400 italic">{log.biggest_challenge}</p>
                            </div>
                         </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

const NeuralCalendar = ({ activityMap }: { activityMap: Map<string, any> }) => {
  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (34 - i));
    return d;
  });

  return (
    <div className="grid grid-cols-7 gap-3">
      {days.map((date, i) => {
        const activity = activityMap.get(date.toDateString());
        return (
          <div key={i} className="flex flex-col items-center gap-1">
             <div 
               className={`w-8 h-8 rounded-xl border flex items-center justify-center text-[8px] font-black transition-all ${
                 activity?.weekly 
                   ? 'bg-purple-600/20 border-purple-500/50 text-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                   : activity?.daily
                   ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.4)]'
                   : 'bg-white/5 border-white/5 text-slate-800'
               }`}
             >
               {date.getDate()}
             </div>
          </div>
        );
      })}
    </div>
  );
};

const MOOD_ICONS = {
  energized: '⚡',
  okay: '👍',
  neutral: '😐',
  confused: '😵‍💫',
  overwhelmed: '🌊'
};
