
import React, { useEffect, useState, useMemo } from 'react';
import { PowerBar } from '../components/PowerBar';
import { supabase } from '../lib/supabase';
import { STAGES } from '../constants';
import { Profile } from '../types';
import { StageTerminal } from './StageTerminal';

interface StageMetrics {
  theoryScore: number;
  projectAvg: number;
  projectCount: number;
  masteryScore: number;
}

export const Dashboard: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeStageId, setActiveStageId] = useState<number | null>(null);
  const [stageMetrics, setStageMetrics] = useState<Record<number, StageMetrics>>({});
  const [calculatedStreak, setCalculatedStreak] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchProfileAndMetrics();
  }, []);

  const calculateStreak = (journals: any[]) => {
    if (!journals || journals.length === 0) return 0;
    
    // Sort unique dates descending
    const dates = Array.from(new Set(
      journals.map(j => new Date(j.created_at).toLocaleDateString('en-CA'))
    )).sort((a, b) => b.localeCompare(a));

    const today = new Date().toLocaleDateString('en-CA');
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toLocaleDateString('en-CA');

    // If latest entry isn't today or yesterday, streak is broken
    if (dates[0] !== today && dates[0] !== yesterday) return 0;

    let streak = 1;
    let currentCheck = new Date(dates[0]);

    for (let i = 1; i < dates.length; i++) {
      const prevDay = new Date(currentCheck);
      prevDay.setDate(prevDay.getDate() - 1);
      const prevDayStr = prevDay.toLocaleDateString('en-CA');

      if (dates[i] === prevDayStr) {
        streak++;
        currentCheck = new Date(dates[i]);
      } else {
        break;
      }
    }
    return streak;
  };

  const fetchProfileAndMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setLoading(false);
        return;
      }

      const [pRes, qRes, rRes, sRes, eRes, jRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        supabase.from('theory_questions').select('id, stage_id'),
        supabase.from('mcq_responses').select('question_id, is_correct').eq('user_id', user.id),
        supabase.from('project_submissions').select('stage_level, status, average_score, eval_data').eq('user_id', user.id),
        supabase.from('peer_evaluations').select('scores').eq('reviewee_id', user.id),
        supabase.from('daily_journals').select('created_at').eq('user_id', user.id).order('created_at', { ascending: false })
      ]);

      if (pRes.error) throw pRes.error;
      if (!pRes.data) return;

      setProfile(pRes.data);

      // Streak logic
      const streak = calculateStreak(jRes.data || []);
      setCalculatedStreak(streak);
      
      // Update DB if different
      if (pRes.data.streak_count !== streak) {
        supabase.from('profiles').update({ streak_count: streak }).eq('id', user.id).then();
      }

      const metricsMap: Record<number, StageMetrics> = {};
      const responsesByQuestionId = new Map(rRes.data?.map(r => [r.question_id, r.is_correct]) || []);
      const questionsByStage = new Map<number, any[]>();
      qRes.data?.forEach(q => {
        if (!questionsByStage.has(q.stage_id)) questionsByStage.set(q.stage_id, []);
        questionsByStage.get(q.stage_id)?.push(q);
      });

      const submissionsByStage = new Map<number, any[]>();
      sRes.data?.forEach(s => {
        if (!submissionsByStage.has(s.stage_level)) submissionsByStage.set(s.stage_level, []);
        submissionsByStage.get(s.stage_level)?.push(s);
      });

      STAGES.forEach(stage => {
        const stageQuestions = questionsByStage.get(stage.id) || [];
        const correctCount = stageQuestions.filter(q => responsesByQuestionId.get(q.id) === true).length;
        const theoryScore = stageQuestions.length > 0 ? Math.round((correctCount / stageQuestions.length) * 100) : 0;

        const stageSubmissions = submissionsByStage.get(stage.id)?.filter(s => s.status === 'cleared') || [];
        const totalScore = stageSubmissions.reduce((sum, s) => sum + (Number(s.average_score) || 0), 0);
        const projectAvg = stageSubmissions.length > 0 ? Math.round((totalScore / stageSubmissions.length) * 10) : 0;

        let hasAudit = (eRes.data && eRes.data.length > 0);
        let masteryScore = 0;
        
        if (hasAudit) {
          let fPoints = 0, fCount = 0;
          stageSubmissions.forEach(s => {
            if (s.eval_data?.signals) {
              Object.values(s.eval_data.signals).forEach((status: any) => {
                fCount++;
                if (status === 'pass') fPoints += 100;
                else if (status === 'weak') fPoints += 50;
              });
            }
          });
          const fMastery = fCount > 0 ? fPoints / fCount : 0;

          let pPoints = 0, pCount = 0;
          eRes.data?.forEach(e => {
            const pScores = e.scores?.peer || e.scores;
            if (pScores) {
              Object.values(pScores).forEach((v: any) => {
                const val = typeof v === 'object' ? (v.score || 0) : Number(v);
                pPoints += (val * 10);
                pCount++;
              });
            }
          });
          const pMastery = pCount > 0 ? pPoints / pCount : 0;
          masteryScore = Math.round((fMastery + pMastery) / (fMastery > 0 && pMastery > 0 ? 2 : 1));
        }

        metricsMap[stage.id] = { theoryScore, projectAvg, projectCount: stageSubmissions.length, masteryScore };
      });

      setStageMetrics(metricsMap);
    } catch (err: any) {
      console.error("Dashboard Sync Failure:", err);
      setError("System Telemetry Link Broken.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center gap-4 text-white">
      <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-[10px] font-black uppercase tracking-widest animate-pulse">Syncing Mission Data...</p>
    </div>
  );

  if (activeStageId) {
    return (
      <StageTerminal 
        stageId={activeStageId} 
        onClose={() => {
          setActiveStageId(null);
          fetchProfileAndMetrics();
        }} 
      />
    );
  }

  return (
    <div className="p-4 md:p-12 space-y-12 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Operational Intelligence Active
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-white tracking-tighter italic uppercase">
            OPERATIONS <span className="text-indigo-400">CENTER</span>
          </h1>
          <p className="text-slate-400 font-medium">Architect: <span className="text-white font-bold">{profile?.full_name}</span> • Sector {profile?.current_stage}</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="glass-card px-6 py-3 rounded-2xl border border-indigo-500/20 flex items-center gap-4">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-xl">⚡</div>
            <div>
              <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none">Neural Continuity</div>
              <div className="text-xl font-black text-white leading-none mt-1">{calculatedStreak} <span className="text-[10px] text-indigo-400 uppercase tracking-widest">Days</span></div>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
        <div className="lg:col-span-3 space-y-12 order-2 lg:order-1">
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {STAGES.map((stage) => {
              const isUnlocked = stage.level <= (profile?.current_stage || 1);
              const m = stageMetrics[stage.id] || { theoryScore: 0, projectAvg: 0, projectCount: 0, masteryScore: 0 };
              
              return (
                <button 
                  key={stage.id} 
                  disabled={!isUnlocked}
                  onClick={() => setActiveStageId(stage.id)}
                  className={`glass-card p-10 rounded-[3rem] text-left transition-all ${
                    isUnlocked ? 'border-indigo-500/30 hover:scale-[1.02] cursor-pointer' : 'opacity-30 grayscale cursor-not-allowed'
                  }`}
                >
                  <div className="flex justify-between items-center mb-8">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-black text-indigo-400 text-xs italic">0{stage.level}</div>
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">{isUnlocked ? 'Verified' : 'Locked'}</span>
                  </div>
                  <h3 className="font-black text-white text-2xl mb-1 italic uppercase tracking-tight">{stage.name}</h3>
                  
                  <div className="space-y-6 mt-8">
                    <DashboardMetric label="Theory" val={m.theoryScore} color="bg-indigo-500" />
                    <DashboardMetric label="Build" val={m.projectAvg} color="bg-purple-500" />
                    <DashboardMetric label="Mastery" val={m.masteryScore} color="bg-emerald-500" />
                  </div>
                </button>
              );
            })}
          </section>
        </div>

        <aside className="order-1 lg:order-2 space-y-8">
          {profile && <PowerBar data={profile.power_data} />}
        </aside>
      </div>
    </div>
  );
};

const DashboardMetric = ({ label, val, color }: { label: string; val: number; color: string }) => (
  <div className="space-y-2">
    <div className="flex justify-between text-[9px] font-black text-slate-500 uppercase tracking-widest">
      <span>{label}</span>
      <span className="text-white">{val}%</span>
    </div>
    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
      <div className={`h-full ${color} transition-all duration-1000`} style={{ width: `${val}%` }} />
    </div>
  </div>
);
