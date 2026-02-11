
import React, { useState } from 'react';
import { FACULTY_MASTERY_CRITERIA, PEER_MASTERY_CRITERIA } from '../constants';
import { supabase } from '../lib/supabase';

interface MasteryEvaluationProps {
  student: any;
  onClose: () => void;
}

export const MasteryEvaluation: React.FC<MasteryEvaluationProps> = ({ student, onClose }) => {
  const [facultyScores, setFacultyScores] = useState<Record<string, { score: number, comment: string }>>(
    Object.fromEntries(FACULTY_MASTERY_CRITERIA.map(c => [c, { score: 7, comment: '' }]))
  );

  const [peerScores, setPeerScores] = useState<Record<string, { score: number, comment: string }>>(
    Object.fromEntries(PEER_MASTERY_CRITERIA.map(c => [c, { score: 8, comment: '' }]))
  );

  const [isSaving, setIsSaving] = useState(false);

  const handleScoreChange = (type: 'faculty' | 'peer', criteria: string, value: number) => {
    const setter = type === 'faculty' ? setFacultyScores : setPeerScores;
    setter(prev => ({ ...prev, [criteria]: { ...prev[criteria], score: value } }));
  };

  const handleCommentChange = (type: 'faculty' | 'peer', criteria: string, value: string) => {
    const setter = type === 'faculty' ? setFacultyScores : setPeerScores;
    setter(prev => ({ ...prev, [criteria]: { ...prev[criteria], comment: value } }));
  };

  const saveEvaluation = async () => {
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Calculate Blended Mastery Score for Profile update
      // Fix: Explicitly cast values to avoid "Property 'score' does not exist on type 'unknown'" error.
      const fVals = Object.values(facultyScores) as { score: number }[];
      const pVals = Object.values(peerScores) as { score: number }[];
      
      const fAvg = fVals.reduce((a, b) => a + b.score, 0) / fVals.length;
      const pAvg = pVals.reduce((a, b) => a + b.score, 0) / pVals.length;
      const totalMastery = Math.round(((fAvg + pAvg) / 2) * 10);

      // 1. Log the audit in evaluations table
      const { error: evalError } = await supabase.from('peer_evaluations').insert({
        reviewer_id: user?.id,
        reviewee_id: student.id,
        scores: { faculty: facultyScores, peer: peerScores },
        feedback: "Integrated Mastery Audit Complete"
      });
      if (evalError) throw evalError;

      // 2. Synchronize profile power data
      const { error: profileError } = await supabase.from('profiles').update({
        power_data: {
          total: totalMastery,
          completion: Math.min(100, (student.power_data?.completion || 0) + 10), // Example increments
          performance: Math.round(fAvg * 10),
          consistency: Math.round(pAvg * 10)
        }
      }).eq('id', student.id);
      
      if (profileError) throw profileError;

      alert("Neural integrity evaluation synchronized. Profile power updated.");
      onClose();
    } catch (e: any) {
      alert("Sync Failed: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen p-8 pb-32 animate-in zoom-in-95 duration-500 relative bg-[#020617]">
      <div className="max-w-6xl mx-auto space-y-12 relative z-10">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all">
              <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="flex items-center gap-4">
              <img src={student.avatar_url || `https://i.pravatar.cc/150?u=${student.id}`} className="w-16 h-16 rounded-2xl border-2 border-indigo-500" alt="" />
              <div>
                <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Mastery Verification</div>
                <h1 className="text-4xl font-black text-white tracking-tight">{student.full_name}</h1>
                <p className="text-slate-500 font-medium italic">Sector {student.current_stage} Operations</p>
              </div>
            </div>
          </div>
          <button 
            disabled={isSaving}
            onClick={saveEvaluation}
            className="h-14 px-8 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
          >
            {isSaving ? 'Encrypting...' : 'Finalize Audit'}
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <section className="glass-card p-8 rounded-[2.5rem] space-y-8 border border-white/5">
            <h2 className="text-xl font-black text-white italic tracking-tight uppercase border-b border-white/5 pb-4">Faculty Signals</h2>
            <div className="space-y-10">
              {FACULTY_MASTERY_CRITERIA.map(c => (
                <CriteriaRow 
                  key={c} label={c} data={facultyScores[c]} accentColor="indigo"
                  onScoreChange={(v: number) => handleScoreChange('faculty', c, v)}
                  onCommentChange={(v: string) => handleCommentChange('faculty', c, v)}
                />
              ))}
            </div>
          </section>

          <section className="glass-card p-8 rounded-[2.5rem] space-y-8 border border-white/5">
            <h2 className="text-xl font-black text-white italic tracking-tight uppercase border-b border-white/5 pb-4">Peer Signal Analytics</h2>
            <div className="space-y-10">
              {PEER_MASTERY_CRITERIA.map(c => (
                <CriteriaRow 
                  key={c} label={c} data={peerScores[c]} accentColor="purple"
                  onScoreChange={(v: number) => handleScoreChange('peer', c, v)}
                  onCommentChange={(v: string) => handleCommentChange('peer', c, v)}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

const CriteriaRow = ({ label, data, accentColor, onScoreChange, onCommentChange }: any) => {
  const isIndigo = accentColor === 'indigo';
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end">
        <span className="text-xs font-black text-slate-500 uppercase tracking-widest">{label}</span>
        <span className={`text-2xl font-black ${isIndigo ? 'text-indigo-400' : 'text-purple-400'}`}>{data.score}</span>
      </div>
      <input 
        type="range" min="0" max="10" step="1" value={data.score} 
        onChange={(e) => onScoreChange(parseInt(e.target.value))}
        className="w-full h-1 bg-white/5 appearance-none rounded-full accent-indigo-500 cursor-pointer"
      />
      <textarea 
        placeholder={`Insight for ${label}...`}
        value={data.comment}
        onChange={(e) => onCommentChange(e.target.value)}
        className="w-full p-4 text-xs bg-white/5 border border-white/10 rounded-xl text-slate-300 outline-none focus:border-indigo-500"
        rows={2}
      />
    </div>
  );
};
