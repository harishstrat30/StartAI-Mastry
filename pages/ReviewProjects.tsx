
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { FacultyReview } from './FacultyReview';
import { ProjectSubmission } from '../types';

export const ReviewProjects: React.FC = () => {
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<ProjectSubmission | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('project_submissions')
        .select('*, profiles:user_id (full_name)')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedSubmissions: ProjectSubmission[] = data.map((sub: any) => ({
          ...sub,
          user_name: sub.profiles?.full_name || 'Unknown Architect'
        }));
        setSubmissions(formattedSubmissions);
      }
    } catch (err) {
      console.error("Error fetching submissions:", err);
    } finally {
      setLoading(false);
    }
  };

  if (selectedSubmission) {
    return (
      <FacultyReview 
        submission={selectedSubmission} 
        onClose={() => {
          setSelectedSubmission(null);
          fetchSubmissions();
        }} 
      />
    );
  }

  return (
    <div className="p-4 md:p-12 space-y-8 animate-in fade-in duration-500 max-w-7xl mx-auto">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-widest mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
          Awaiting Verification
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white italic tracking-tighter uppercase">MISSION <span className="text-indigo-400">VERIFICATION</span></h1>
        <p className="text-slate-500 font-medium">Verify architectural integrity and protocol compliance for submitted builds.</p>
      </header>

      <div className="glass-card rounded-[2rem] md:rounded-[3rem] overflow-hidden border-white/5 shadow-2xl">
        {loading ? (
          <div className="p-32 text-center">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <p className="uppercase font-black text-slate-600 text-[10px] tracking-widest">Scanning Submission Logs...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-32 text-center space-y-4">
            <div className="text-5xl grayscale opacity-20">📡</div>
            <p className="uppercase font-black text-slate-600 text-xs tracking-widest">No pending transmissions detected.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-white/5 border-b border-white/5">
                <tr>
                  <th className="px-6 md:px-10 py-6 text-[10px] font-black uppercase text-slate-500 tracking-widest">Architecture</th>
                  <th className="px-6 md:px-10 py-6 text-[10px] font-black uppercase text-slate-500 tracking-widest">Operator</th>
                  <th className="px-6 md:px-10 py-6 text-[10px] font-black uppercase text-slate-500 tracking-widest">Score</th>
                  <th className="px-6 md:px-10 py-6 text-[10px] font-black uppercase text-slate-500 tracking-widest">Status</th>
                  <th className="px-6 md:px-10 py-6 text-[10px] font-black uppercase text-slate-500 tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {submissions.map(sub => (
                  <tr key={sub.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 md:px-10 py-8">
                      <div className="font-black text-white group-hover:text-indigo-400 transition-colors">{sub.definition.objective}</div>
                      <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mt-1">Protocol Level {sub.stage_level}</div>
                    </td>
                    <td className="px-6 md:px-10 py-8">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-black">
                          {sub.user_name?.charAt(0)}
                        </div>
                        <span className="text-xs font-bold text-slate-300">{sub.user_name}</span>
                      </div>
                    </td>
                    <td className="px-6 md:px-10 py-8">
                      {sub.average_score ? (
                        <div className="font-black text-white">{sub.average_score}<span className="text-[10px] text-slate-500 ml-1">AVG</span></div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest italic">Unscored</span>
                      )}
                    </td>
                    <td className="px-6 md:px-10 py-8">
                      <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                        sub.status === 'pending' 
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                          : sub.status === 'cleared'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-6 md:px-10 py-8 text-right">
                      <button 
                        onClick={() => setSelectedSubmission(sub)}
                        className="bg-white text-slate-950 px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-400 transition-all shadow-xl hover:shadow-indigo-500/20"
                      >
                        {sub.status === 'pending' ? 'Enter Terminal' : 'View Protocol'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
