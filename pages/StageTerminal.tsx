import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ProjectSubmission, Topic, Chapter, ChapterAsset, ChapterTask } from '../types';

interface StageTerminalProps {
  stageId: number;
  onClose: () => void;
}

export const StageTerminal: React.FC<StageTerminalProps> = ({ stageId, onClose }) => {
  const [activeTab, setActiveTab] = useState<'learning' | 'clearance'>('learning');
  const [topics, setTopics] = useState<Topic[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [chapterAssets, setChapterAssets] = useState<ChapterAsset[]>([]);
  const [chapterTasks, setChapterTasks] = useState<ChapterTask[]>([]);
  const [stageQuestions, setStageQuestions] = useState<any[]>([]);
  const [progress, setProgress] = useState<string[]>([]);
  const [responses, setResponses] = useState<any[]>([]);
  const [submission, setSubmission] = useState<ProjectSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmittingMcq, setIsSubmittingMcq] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStageData();
  }, [stageId]);

  const fetchStageData = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Primary UI Data
      const { data: tData, error: tError } = await supabase
        .from('topics')
        .select('id, stage_id, title, sequence')
        .eq('stage_id', stageId)
        .order('sequence', { ascending: true });
      
      if (tError) throw tError;
      setTopics(tData || []);
      
      // Parallel Meta Data
      const [progData, rData, subData, qData] = await Promise.all([
        supabase.from('chapter_progress').select('chapter_id').eq('user_id', user.id),
        supabase.from('mcq_responses').select('question_id, is_correct, selected_option').eq('user_id', user.id),
        supabase.from('project_submissions').select('id, status, average_score').eq('user_id', user.id).eq('stage_level', stageId).maybeSingle(),
        supabase.from('theory_questions').select('id, question_text, options, correct_option, sequence').eq('stage_id', stageId).order('sequence', { ascending: true })
      ]);

      setProgress(progData.data?.map(p => p.chapter_id) || []);
      setResponses(rData.data || []);
      setSubmission(subData.data as any);
      setStageQuestions(qData.data || []);
    } catch (err: any) {
      console.error("Sync Error:", err);
      setError("Protocols failed to initialize.");
    } finally {
      setLoading(false);
    }
  };

  const loadChapters = async (topicId: string) => {
    setSelectedTopicId(topicId);
    setSelectedChapter(null);
    const { data } = await supabase
      .from('chapters')
      .select('id, topic_id, title, description, sequence')
      .eq('topic_id', topicId)
      .order('sequence', { ascending: true });
    setChapters(data || []);
  };

  const loadChapterDetails = async (chapter: Chapter) => {
    setSelectedChapter(chapter);
    const [assetsRes, tasksRes] = await Promise.all([
      supabase.from('chapter_assets').select('id, asset_type, title, value, sequence').eq('chapter_id', chapter.id).order('sequence', { ascending: true }),
      supabase.from('chapter_tasks').select('id, title, description, sequence').eq('chapter_id', chapter.id).order('sequence', { ascending: true })
    ]);
    setChapterAssets(assetsRes.data || []);
    setChapterTasks(tasksRes.data || []);
  };

  const handleMcqSubmit = async (questionId: string, optionIndex: number) => {
    if (isSubmittingMcq) return;
    setIsSubmittingMcq(true);
    const question = stageQuestions.find(q => q.id === questionId);
    if (!question) {
      setIsSubmittingMcq(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const isCorrect = question.correct_option === optionIndex;

    const { error } = await supabase.from('mcq_responses').upsert({
      user_id: user?.id,
      question_id: questionId,
      selected_option: optionIndex,
      is_correct: isCorrect
    }, { onConflict: 'user_id,question_id' });

    if (!error) {
      // Optimistic update for UI feel
      setResponses(prev => {
        const other = prev.filter(r => r.question_id !== questionId);
        return [...other, { question_id: questionId, selected_option: optionIndex, is_correct: isCorrect }];
      });
    }
    setIsSubmittingMcq(false);
  };

  const markChapterComplete = async (chapterId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('chapter_progress').insert({ user_id: user?.id, chapter_id: chapterId });
    if (!error) setProgress(prev => [...prev, chapterId]);
  };

  const totalCorrect = stageQuestions.filter(q => {
    const r = responses.find(res => res.question_id === q.id);
    return r && r.is_correct;
  }).length;
  
  const theoryProgress = stageQuestions.length > 0 ? (totalCorrect / stageQuestions.length) * 100 : 0;

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617]">
       <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="p-4 md:p-12 space-y-12 animate-in slide-in-from-right-8 duration-500 max-w-7xl mx-auto pb-40">
      <header className="flex flex-col lg:flex-row justify-between lg:items-center gap-8 border-b border-white/5 pb-10">
        <div className="flex items-center gap-6">
           <button onClick={onClose} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 text-white transition-all border border-white/5">
             <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
           </button>
           <div>
             <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Sector Control Terminal</div>
             <h1 className="text-4xl md:text-5xl font-black text-white italic uppercase tracking-tighter">STAGE 0{stageId}</h1>
           </div>
        </div>

        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
          {(['learning', 'clearance'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-white'}`}>
              {tab === 'learning' ? 'Neural Sync' : 'Stage Clearance'}
            </button>
          ))}
        </div>
      </header>

      {activeTab === 'learning' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-4 space-y-4">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Mastery Topics</h3>
            {topics.map(topic => (
              <div key={topic.id} className="space-y-2">
                <button onClick={() => loadChapters(topic.id)} className={`w-full text-left p-4 rounded-xl border transition-all ${selectedTopicId === topic.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/5 bg-white/5'}`}>
                  <h3 className="font-bold text-white text-sm uppercase tracking-tight">{topic.title}</h3>
                </button>
                {selectedTopicId === topic.id && (
                  <div className="ml-4 space-y-1 animate-in slide-in-from-top-2">
                    {chapters.map(chapter => (
                      <button key={chapter.id} onClick={() => loadChapterDetails(chapter as any)} className={`w-full text-left p-3 rounded-lg text-xs font-medium transition-all ${selectedChapter?.id === chapter.id ? 'bg-purple-600 text-white' : 'text-slate-400 hover:bg-white/5'}`}>
                        {progress.includes(chapter.id) ? '✓ ' : '○ '}{chapter.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </aside>

          <main className="lg:col-span-8">
            {selectedChapter ? (
              <div className="glass-card p-10 rounded-[3rem] space-y-10 animate-in fade-in zoom-in-95 duration-500">
                <header>
                  <h2 className="text-3xl font-black text-white italic">{selectedChapter.title}</h2>
                  <p className="text-slate-400 mt-2">{selectedChapter.description}</p>
                </header>
                
                <div className="space-y-8">
                  {chapterAssets.map(asset => (
                    <div key={asset.id}>
                      {asset.asset_type === 'youtube' && (
                        <div className="aspect-video rounded-3xl overflow-hidden shadow-2xl"><iframe className="w-full h-full" src={asset.value.replace('watch?v=', 'embed/')} allowFullScreen></iframe></div>
                      )}
                      {asset.asset_type === 'text' && <div className="text-slate-300 leading-relaxed bg-white/5 p-8 rounded-2xl border border-white/5 whitespace-pre-wrap">{asset.value}</div>}
                    </div>
                  ))}
                  {chapterTasks.map(task => (
                    <div key={task.id} className="bg-amber-500/5 p-6 rounded-2xl border border-amber-500/20">
                      <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Practical Task</h4>
                      <h5 className="text-white font-bold mb-2">{task.title}</h5>
                      <p className="text-xs text-slate-400">{task.description}</p>
                    </div>
                  ))}
                </div>

                {!progress.includes(selectedChapter.id) && (
                  <button onClick={() => markChapterComplete(selectedChapter.id)} className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs">Confirm Module Mastery</button>
                )}
              </div>
            ) : (
              <div className="p-20 text-center text-slate-600 font-black uppercase text-xs tracking-widest border-2 border-dashed border-white/5 rounded-[3rem] opacity-30">Initialize Neural Stream</div>
            )}
          </main>
        </div>
      ) : (
        <div className="space-y-12 animate-in fade-in duration-500">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                 <section className="glass-card p-10 rounded-[3rem] space-y-8">
                    <div className="flex justify-between items-center border-b border-white/5 pb-6">
                       <h2 className="text-xl font-black text-white italic uppercase tracking-tight">Stage Theory Exam</h2>
                       <div className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${theoryProgress === 100 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
                          {totalCorrect} / {stageQuestions.length} SIGNALS VERIFIED
                       </div>
                    </div>

                    <div className="space-y-12">
                       {stageQuestions.length === 0 ? (
                         <p className="text-center text-slate-600 font-black uppercase text-xs p-20">No Theory Signals provisioned for this stage.</p>
                       ) : (
                         stageQuestions.map((q, idx) => {
                           const resp = responses.find(r => r.question_id === q.id);
                           const showResult = resp !== undefined;
                           return (
                             <div key={q.id} className="space-y-4">
                               <p className="text-white font-bold text-md leading-relaxed">Signal {idx + 1}: {q.question_text}</p>
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                 {q.options.map((opt: string, optIdx: number) => {
                                   const isSelected = resp?.selected_option === optIdx;
                                   const isCorrect = q.correct_option === optIdx;
                                   return (
                                     <button 
                                       key={optIdx}
                                       disabled={showResult}
                                       onClick={() => handleMcqSubmit(q.id, optIdx)}
                                       className={`text-left p-4 rounded-xl text-xs border transition-all ${
                                         showResult 
                                           ? (isCorrect ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : isSelected ? 'border-rose-500 bg-rose-500/10 text-rose-400' : 'opacity-30 border-white/5')
                                           : 'bg-white/5 border-white/5 hover:border-indigo-500/50 hover:bg-white/10'
                                       }`}
                                     >
                                       {opt}
                                     </button>
                                   );
                                 })}
                               </div>
                             </div>
                           )
                         })
                       )}
                    </div>
                 </section>
              </div>

              <aside className="space-y-8">
                 <div className="glass-card p-8 rounded-[2.5rem] space-y-6">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest">Mastery Clearance</h3>
                    <div className="space-y-4">
                       <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          <span>Theory Exam</span>
                          <span className={theoryProgress === 100 ? 'text-emerald-400' : 'text-rose-400'}>{theoryProgress.toFixed(0)}%</span>
                       </div>
                       <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                          <div className={`h-full transition-all duration-1000 ${theoryProgress === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${theoryProgress}%` }} />
                       </div>
                    </div>
                    <div className="space-y-4">
                       <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase tracking-widest">
                          <span>Project Build</span>
                          <span className={submission?.status === 'cleared' ? 'text-emerald-400' : 'text-rose-400'}>{submission?.status === 'cleared' ? 'AUTHORIZED' : 'PENDING'}</span>
                       </div>
                    </div>
                 </div>
              </aside>
           </div>
        </div>
      )}
    </div>
  );
};