
import React, { useState } from 'react';
import { MASTERY_SIGNALS, MASTERY_SIGNAL_COLORS } from '../constants';
import { ProjectSubmission } from '../types';
import { supabase } from '../lib/supabase';

interface FacultyReviewProps {
  submission: ProjectSubmission;
  onClose: () => void;
}

export const FacultyReview: React.FC<FacultyReviewProps> = ({ submission, onClose }) => {
  const [rubric, setRubric] = useState({
    stability: 7,
    simplicity: 8,
    clarity: 6,
    security: 9,
    efficiency: 7
  });

  const [signals, setSignals] = useState<Record<string, 'pass' | 'weak' | 'fail'>>({});
  const [isFinalizing, setIsFinalizing] = useState(false);

  const threshold = 6; 

  const updateSignal = (id: string, status: 'pass' | 'weak' | 'fail') => {
    setSignals(prev => ({ ...prev, [id]: status }));
  };

  const calculateAverage = () => {
    // Explicitly cast to number[] to ensure reduction operations succeed without 'unknown' type errors.
    const vals = Object.values(rubric) as number[];
    const sum = vals.reduce((a, b) => a + b, 0);
    return parseFloat((sum / vals.length).toFixed(2));
  };

  const averageScore = calculateAverage();
  const hasSignalFail = Object.values(signals).includes('fail');
  const canApprove = !hasSignalFail && averageScore >= threshold;

  const handleFinalize = async (status: 'cleared' | 'needs_fix') => {
    setIsFinalizing(true);
    try {
      const { error } = await supabase
        .from('project_submissions')
        .update({
          status: status,
          average_score: averageScore,
          eval_data: {
            rubric,
            signals,
            timestamp: new Date().toISOString()
          }
        })
        .eq('id', submission.id);

      if (error) throw error;
      alert(`Project status updated to: ${status.toUpperCase()}`);
      onClose();
    } catch (err: any) {
      alert('Failed to update submission: ' + err.message);
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 pb-32 animate-in slide-in-from-right-4 duration-300">
       <header className="glass-card p-6 rounded-[2rem] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <button onClick={onClose} className="p-3 hover:bg-white/5 rounded-2xl transition-colors">
              <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div>
              <h1 className="text-2xl font-black text-white italic uppercase tracking-tight">Review: {submission.definition.objective}</h1>
              <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">Submitted by <span className="text-indigo-400">{submission.user_name}</span> • {new Date(submission.created_at).toLocaleDateString()}</p>
            </div>
          </div>
          <div className="flex gap-3">
             {submission.json_file_url && (
               <a 
                 href={submission.json_file_url} 
                 download 
                 className="px-6 py-3 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:bg-white/5"
               >
                 Download Protocol
               </a>
             )}
             <a 
               href={submission.loom_url} 
               target="_blank" 
               className="px-6 py-3 rounded-xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-600/20"
             >
               Watch Proof
             </a>
          </div>
       </header>

       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="glass-card p-8 rounded-[2.5rem] border border-white/5 space-y-8 overflow-y-auto max-h-[70vh] custom-scrollbar">
            <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-white/5 pb-4">Architectural Logs</h2>
            <div className="space-y-6">
              <Detail label="Objective" value={submission.definition.objective} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Detail label="Input Gathering" value={submission.spine.inputGathering} />
                <Detail label="Context" value={submission.spine.contextUnderstanding} />
                <Detail label="Design" value={submission.spine.designBuild} />
                <Detail label="Test/Observe" value={submission.spine.testObserve} />
              </div>
              <div className="space-y-2">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Self-Critique Reflection</span>
                <p className="text-sm text-slate-300 bg-white/5 p-5 rounded-2xl border border-white/5 italic leading-relaxed">
                  "{submission.reflection}"
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-8">
            <div className="glass-card p-8 rounded-[2.5rem] border border-white/5 space-y-8">
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <h2 className="text-[10px] font-black text-white uppercase tracking-widest">Integrity Rubric (0-10)</h2>
                <div className="text-right">
                   <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Average Mastery</div>
                   <div className={`text-2xl font-black ${averageScore >= threshold ? 'text-indigo-400' : 'text-rose-400'}`}>{averageScore}</div>
                </div>
              </div>
              
              <div className="space-y-6">
                {(Object.entries(rubric) as [string, number][]).map(([dim, val]) => (
                  <div key={dim} className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{dim}</span>
                      <span className={`text-xs font-black ${val < threshold ? 'text-rose-500' : 'text-white'}`}>{val}/10</span>
                    </div>
                    <input 
                      type="range" min="0" max="10" step="1"
                      value={val} 
                      onChange={(e) => setRubric(p => ({...p, [dim]: parseInt(e.target.value)}))}
                      className="w-full h-1 bg-white/5 rounded-full appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-8 rounded-[2.5rem] border border-white/5 space-y-6">
              <h2 className="text-[10px] font-black text-white uppercase tracking-widest border-b border-white/5 pb-4">Mastery Signal verification</h2>
              <div className="space-y-5">
                 {MASTERY_SIGNALS.map(signal => (
                   <div key={signal.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 group">
                      <div className="flex-1">
                        <div className="text-[10px] font-black text-slate-200 uppercase tracking-tight">{signal.name}</div>
                        <div className="text-[8px] text-slate-500 uppercase font-black tracking-widest mt-1">{signal.description}</div>
                      </div>
                      <div className="flex gap-2">
                        {(['pass', 'weak', 'fail'] as const).map(status => (
                          <button 
                            key={status}
                            onClick={() => updateSignal(signal.id, status)}
                            className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all border ${
                              signals[signal.id] === status 
                                ? MASTERY_SIGNAL_COLORS[status]
                                : 'bg-transparent border-white/5 text-slate-600 hover:text-white'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          </section>
       </div>

       <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-4xl px-4 z-50">
         <div className="bg-slate-900/90 backdrop-blur-3xl p-6 rounded-[2rem] shadow-2xl flex items-center justify-between border border-white/5 text-white">
            <div className="flex gap-6 items-center">
               <div>
                 <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Verification Status</div>
                 <div className={`text-xs font-black tracking-widest uppercase mt-1 ${hasSignalFail ? 'text-rose-400' : canApprove ? 'text-emerald-400' : 'text-amber-400'}`}>
                   {hasSignalFail ? 'Critical Signal Failure' : canApprove ? 'Architecturally Sound' : 'Threshold Not Met'}
                 </div>
               </div>
            </div>
            <div className="flex gap-4">
              <button 
                disabled={isFinalizing}
                onClick={() => handleFinalize('needs_fix')}
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-rose-500/10 hover:text-rose-500 text-[10px] font-black uppercase tracking-widest border border-white/5 transition-all"
              >
                Reject Protocol
              </button>
              <button 
                disabled={!canApprove || isFinalizing}
                onClick={() => handleFinalize('cleared')}
                className="px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-500/30 transition-all disabled:opacity-20 disabled:grayscale"
              >
                {isFinalizing ? 'Encrypting...' : 'Approve & Clear'}
              </button>
            </div>
         </div>
       </div>
    </div>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div className="space-y-1">
    <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">{label}</span>
    <p className="text-sm text-slate-100 font-medium leading-relaxed">{value}</p>
  </div>
);
