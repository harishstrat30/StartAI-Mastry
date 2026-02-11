
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MasteryEvaluation } from './MasteryEvaluation';
import { StudentDossier } from './StudentDossier';

type AdminTab = 'students' | 'mcqs' | 'curriculum' | 'paths' | 'ideas';

export const FacultyAdmin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('students');
  const [dataList, setDataList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [rowLoading, setRowLoading] = useState<Record<string, boolean>>({});
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [evaluatingStudent, setEvaluatingStudent] = useState<any>(null);
  const [viewingProfile, setViewingProfile] = useState<any>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkJson, setBulkJson] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [nestedData, setNestedData] = useState<Record<string, any>>({});
  
  // Creation States
  const [newPath, setNewPath] = useState({ name: '', description: '' });
  const [newIdea, setNewIdea] = useState({ title: '', description: '', level: 'Basic', path_id: '' });

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  const fetchTabData = async () => {
    setLoading(true);
    setExpandedId(null);
    setNestedData({});
    setConfirmingId(null);
    try {
      if (activeTab === 'students') {
        const { data, error } = await supabase.from('profiles').select('*').order('full_name');
        if (error) throw error;
        setDataList(data || []);
      } else if (activeTab === 'mcqs') {
        const { data, error } = await supabase.from('theory_questions').select('id, question_text, stage_id, level').order('stage_id', { ascending: true });
        if (error) throw error;
        setDataList(data || []);
      } else if (activeTab === 'curriculum') {
        const { data, error } = await supabase.from('topics').select('id, title, stage_id, sequence').order('stage_id', { ascending: true }).order('sequence', { ascending: true });
        if (error) throw error;
        setDataList(data || []);
      } else if (activeTab === 'paths') {
        const { data, error } = await supabase.from('learning_paths').select('id, name, description').order('name');
        if (error) throw error;
        setDataList(data || []);
      } else if (activeTab === 'ideas') {
        const { data, error } = await supabase.from('project_idea_dump').select('*, learning_paths(name)').order('created_at', { ascending: false });
        if (error) throw error;
        setDataList(data || []);
      }
    } catch (err: any) {
      console.error("Tab fetch failed:", err);
      alert("SIGNAL FAILURE: " + (err.message || "Could not access database node."));
    } finally {
      setLoading(false);
    }
  };

  const handleBulkPurge = async () => {
    const tableName = activeTab === 'mcqs' ? 'theory_questions' : 
                      activeTab === 'curriculum' ? 'topics' : 
                      activeTab === 'ideas' ? 'project_idea_dump' : 
                      activeTab === 'students' ? 'profiles' : '';
    
    if (!tableName) return;
    
    const confirmMessage = activeTab === 'students' 
      ? `💣 CRITICAL WARNING: This will permanently delete ALL student records and their history. Proceed with mass purge?`
      : `💣 WARNING: Purge ALL ${activeTab.toUpperCase()} records?`;

    if (!confirm(confirmMessage)) return;

    setLoading(true);
    try {
      if (activeTab === 'students') {
        const { data: targets } = await supabase.from('profiles').select('id').eq('role', 'student');
        if (targets && targets.length > 0) {
          const ids = targets.map(t => t.id);
          const { error } = await supabase.from('profiles').delete().in('id', ids);
          if (error) throw error;
        } else {
          alert("No student profiles detected for purge.");
        }
      } else {
        const { error } = await supabase.from(tableName).delete().neq('id', '00000000-0000-0000-0000-000000000000');
        if (error) throw error;
      }
      
      alert(`VAULT SANITIZED: ${activeTab.toUpperCase()} records cleared.`);
      await fetchTabData();
    } catch (e: any) {
      console.error("Bulk Purge Failed:", e);
      alert("PURGE ABORTED: " + (e.message || "Database rejected the request."));
    } finally {
      setLoading(false);
    }
  };

  const handlePurge = async (table: string, id: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    
    console.log(`Initiating purge for table: ${table}, id: ${id}`);
    
    // We use a state-based confirmation now
    if (confirmingId !== id) {
      console.log('Setting confirmation state for row.');
      setConfirmingId(id);
      return;
    }

    console.log('Confirmation received. Executing deletion protocol.');
    setRowLoading(prev => ({ ...prev, [id]: true }));
    try {
      const { error, count } = await supabase.from(table).delete().eq('id', id);
      
      if (error) {
        console.error("Supabase Delete Error:", error);
        throw error;
      }
      
      console.log(`Deletion successful. Rows affected: ${count}`);
      setConfirmingId(null);
      await fetchTabData();
    } catch (err: any) {
      console.error("Purge Exception Catch:", err);
      alert("SIGNAL TERMINATION FAILED: " + (err.message || "Constraint violation or RLS rejection."));
    } finally {
      setRowLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleBulkInjection = async () => {
    if (!bulkJson.trim()) return;
    setLoading(true);
    try {
      const items = JSON.parse(bulkJson);
      const tableName = activeTab === 'mcqs' ? 'theory_questions' : 
                        activeTab === 'curriculum' ? 'topics' : 
                        activeTab === 'ideas' ? 'project_idea_dump' : '';
      if (!tableName) throw new Error("Invalid table selection.");
      const { error } = await supabase.from(tableName).insert(items);
      if (error) throw error;
      alert(`SUCCESS: Injected ${items.length} records into the vault.`);
      setBulkJson('');
      setBulkMode(false);
      fetchTabData();
    } catch (e: any) {
      alert("Injection Protocol Failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopicSubRecords = async (topicId: string) => {
    if (expandedId === topicId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(topicId);
    if (nestedData[topicId]) return;
    try {
      const { data: chapters } = await supabase
        .from('chapters')
        .select(`
          id, title, description, sequence,
          chapter_assets(id, asset_type, title, value, sequence),
          chapter_tasks(id, title, description, sequence)
        `)
        .eq('topic_id', topicId)
        .order('sequence', { ascending: true });
      setNestedData(prev => ({ ...prev, [topicId]: chapters || [] }));
    } catch (err) {
      console.error("Failed to fetch sub-records:", err);
    }
  };

  const handleCreatePath = async () => {
    if (!newPath.name) return;
    setLoading(true);
    const { error } = await supabase.from('learning_paths').insert([newPath]);
    if (!error) {
      setNewPath({ name: '', description: '' });
      fetchTabData();
    } else {
      alert("Path init failed: " + error.message);
      setLoading(false);
    }
  };

  const handleCreateIdea = async () => {
    if (!newIdea.title) return;
    setLoading(true);
    const { error } = await supabase.from('project_idea_dump').insert([{
      ...newIdea,
      path_id: newIdea.path_id || null
    }]);
    if (!error) {
      setNewIdea({ title: '', description: '', level: 'Basic', path_id: '' });
      fetchTabData();
    } else {
      alert("Idea log failed: " + error.message);
      setLoading(false);
    }
  };

  if (evaluatingStudent) return <MasteryEvaluation student={evaluatingStudent} onClose={() => setEvaluatingStudent(null)} />;
  if (viewingProfile) return <StudentDossier student={viewingProfile} onClose={() => setViewingProfile(null)} />;

  return (
    <div className="p-4 md:p-12 space-y-12 animate-in fade-in duration-500 pb-40">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-5xl font-black text-white italic uppercase tracking-tighter">COMMAND <span className="text-indigo-400">CENTER</span></h1>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em]">Mastery Program Control Terminal</p>
        </div>
        
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 overflow-x-auto">
          {(['students', 'mcqs', 'curriculum', 'paths', 'ideas'] as AdminTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setBulkMode(false); }}
              className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-white'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      {/* Action Bar */}
      <div className="flex justify-end gap-4">
        <button 
          disabled={loading}
          onClick={handleBulkPurge}
          className="px-6 py-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-rose-500 hover:text-white transition-all disabled:opacity-30 disabled:cursor-wait"
        >
          {loading ? 'PURGING...' : `Clear All ${activeTab === 'students' ? 'Students' : activeTab.toUpperCase()}`}
        </button>
        {activeTab !== 'students' && (
          <button 
            disabled={loading}
            onClick={() => setBulkMode(!bulkMode)} 
            className="px-6 py-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-indigo-500/20 transition-all disabled:opacity-30"
          >
            {bulkMode ? 'Cancel Injection' : 'Bulk JSON Injector'}
          </button>
        )}
      </div>

      {bulkMode && (
        <section className="glass-card p-10 rounded-[3rem] border border-indigo-500/30 space-y-6 animate-in slide-in-from-top-4">
          <h2 className="text-xl font-black text-white italic uppercase">Signal Injection Buffer</h2>
          <textarea 
            className="w-full h-64 bg-black/40 border border-white/10 rounded-3xl p-6 text-indigo-300 text-xs font-mono outline-none focus:border-indigo-500"
            placeholder={activeTab === 'mcqs' ? '[{"question_text": "...", "options": ["..."], "correct_option": 0, "stage_id": 1, "level": "Basic"}]' : '[{"title": "...", "stage_id": 1, "sequence": 0}]'}
            value={bulkJson}
            onChange={e => setBulkJson(e.target.value)}
          />
          <button 
            disabled={loading}
            onClick={handleBulkInjection} 
            className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-[0.3em] text-[10px] shadow-xl disabled:opacity-30"
          >
            {loading ? 'Initializing Stream...' : 'Execute Injection Protocol'}
          </button>
        </section>
      )}

      {/* Manual Path/Idea Adders */}
      {activeTab === 'paths' && !bulkMode && (
        <section className="glass-card p-8 rounded-[2.5rem] border border-white/5 space-y-6">
          <h2 className="text-lg font-black text-white italic uppercase tracking-tight">Initialize New Path</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input placeholder="Path Name" value={newPath.name} onChange={e => setNewPath({...newPath, name: e.target.value})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-white text-sm outline-none focus:border-indigo-500" />
            <input placeholder="Description" value={newPath.description} onChange={e => setNewPath({...newPath, description: e.target.value})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-white text-sm outline-none focus:border-indigo-500" />
          </div>
          <button disabled={loading} onClick={handleCreatePath} className="w-full py-3 bg-indigo-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest disabled:opacity-30">Create Learning Path</button>
        </section>
      )}

      {activeTab === 'ideas' && !bulkMode && (
        <section className="glass-card p-8 rounded-[2.5rem] border border-white/5 space-y-6">
          <h2 className="text-lg font-black text-white italic uppercase tracking-tight">Queue Project Idea</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input placeholder="Project Title" value={newIdea.title} onChange={e => setNewIdea({...newIdea, title: e.target.value})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-white text-sm outline-none focus:border-indigo-500" />
            <select value={newIdea.level} onChange={e => setNewIdea({...newIdea, level: e.target.value})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-white text-xs outline-none">
              <option value="Basic" className="bg-slate-900">Basic</option>
              <option value="Intermediate" className="bg-slate-900">Intermediate</option>
              <option value="Expert" className="bg-slate-900">Expert</option>
            </select>
            <input placeholder="Path ID (Optional)" value={newIdea.path_id} onChange={e => setNewIdea({...newIdea, path_id: e.target.value})} className="bg-white/5 border border-white/10 rounded-xl p-4 text-white text-xs outline-none" />
          </div>
          <textarea placeholder="Description" value={newIdea.description} onChange={e => setNewIdea({...newIdea, description: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-xs outline-none" rows={2} />
          <button disabled={loading} onClick={handleCreateIdea} className="w-full py-3 bg-indigo-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest disabled:opacity-30">Log Project Blueprint</button>
        </section>
      )}

      <section className="glass-card p-10 rounded-[3rem] border border-white/5 min-h-[400px] relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[2px] z-20 rounded-[3rem]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400">Processing Protocol...</span>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {activeTab === 'students' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-white/5">
                  <tr className="text-[10px] font-black uppercase text-slate-500 tracking-widest">
                    <th className="pb-6 px-4">Architect</th>
                    <th className="pb-6 px-4">Stage</th>
                    <th className="pb-6 px-4">Internship Start</th>
                    <th className="pb-6 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {dataList.map(s => (
                    <tr key={s.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-6 px-4">
                        <div className="flex items-center gap-4">
                          <img src={s.avatar_url || `https://i.pravatar.cc/150?u=${s.id}`} className="w-10 h-10 rounded-xl" alt="" />
                          <div>
                             <div className="font-black text-white text-sm">{s.full_name}</div>
                             <div className="text-[9px] text-indigo-400 uppercase font-black">{s.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-6 px-4"><span className="text-xs font-bold text-slate-400">Sector {s.current_stage}</span></td>
                      <td className="py-6 px-4">
                        <span className="text-xs font-mono text-slate-500">{s.internship_start_date || 'N/A'}</span>
                      </td>
                      <td className="py-6 px-4 text-right">
                        <div className="flex gap-3 justify-end">
                          <button onClick={() => setViewingProfile(s)} className="px-5 py-2 bg-indigo-600/10 border border-indigo-600/30 text-indigo-400 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-600 hover:text-white transition-all whitespace-nowrap">Dossier</button>
                          <button onClick={() => setEvaluatingStudent(s)} className="px-5 py-2 bg-white text-slate-950 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-400 transition-all whitespace-nowrap">Audit</button>
                          <button 
                            disabled={rowLoading[s.id]}
                            onClick={(e) => handlePurge('profiles', s.id, e)} 
                            className={`px-5 py-2 rounded-lg text-[10px] font-black uppercase transition-all whitespace-nowrap ${
                                confirmingId === s.id 
                                    ? 'bg-amber-500 text-white animate-pulse' 
                                    : 'bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500 hover:text-white'
                            } disabled:opacity-30`}
                          >
                            {rowLoading[s.id] ? '...' : (confirmingId === s.id ? 'CONFIRM?' : 'Del')}
                          </button>
                          {confirmingId === s.id && (
                              <button 
                                onClick={() => setConfirmingId(null)}
                                className="px-3 py-2 text-slate-500 hover:text-white text-[9px] font-black uppercase tracking-widest"
                              >
                                ESC
                              </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(activeTab === 'mcqs' || activeTab === 'curriculum') && (
            <div className="space-y-4">
              {dataList.map(item => (
                <div key={item.id} className="flex flex-col gap-4">
                  <div 
                    onClick={() => activeTab === 'curriculum' && fetchTopicSubRecords(item.id)}
                    className={`p-6 bg-white/5 border border-white/10 rounded-[2rem] flex justify-between items-center group transition-all ${activeTab === 'curriculum' ? 'cursor-pointer hover:bg-white/10' : ''}`}
                  >
                    <div>
                      <p className="text-sm font-bold text-white leading-relaxed">{item.question_text || item.title}</p>
                      <p className="text-[9px] text-slate-500 uppercase font-black mt-2">Stage {item.stage_id} • {item.level || `Seq: ${item.sequence}`}</p>
                    </div>
                    <div className="flex items-center gap-4">
                       {activeTab === 'curriculum' && (
                         <svg className={`w-5 h-5 text-slate-500 transition-transform ${expandedId === item.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                         </svg>
                       )}
                      <button 
                        disabled={rowLoading[item.id]}
                        onClick={(e) => handlePurge(activeTab === 'mcqs' ? 'theory_questions' : 'topics', item.id, e)} 
                        className={`p-3 transition-all rounded-xl ${
                            confirmingId === item.id 
                                ? 'bg-amber-500 text-white' 
                                : 'text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100'
                        } disabled:opacity-30`}
                      >
                         {rowLoading[item.id] ? '...' : (confirmingId === item.id ? <span className="text-[10px] font-black px-2">CONFIRM?</span> : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>)}
                      </button>
                    </div>
                  </div>
                  {activeTab === 'curriculum' && expandedId === item.id && (
                    <div className="ml-8 space-y-4 border-l-2 border-indigo-500/20 pl-8 animate-in slide-in-from-top-2">
                       {!nestedData[item.id] ? (
                         <div className="text-[10px] font-black text-slate-600 uppercase py-4">Loading Module Chapters...</div>
                       ) : nestedData[item.id].length === 0 ? (
                         <div className="text-[10px] font-black text-slate-700 uppercase py-4">No chapters initialized.</div>
                       ) : (
                         nestedData[item.id].map((chapter: any) => (
                           <div key={chapter.id} className="p-4 bg-white/[0.03] border border-white/5 rounded-2xl">
                             <h4 className="text-sm font-bold text-slate-200">{chapter.title}</h4>
                             <div className="flex gap-4 mt-2">
                               <span className="text-[8px] text-slate-500 font-black uppercase">Assets: {chapter.chapter_assets?.length || 0}</span>
                               <span className="text-[8px] text-slate-500 font-black uppercase">Tasks: {chapter.chapter_tasks?.length || 0}</span>
                             </div>
                           </div>
                         ))
                       )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'paths' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dataList.map(path => (
                <div key={path.id} className="p-8 bg-white/5 border border-white/10 rounded-[2.5rem] relative group">
                  <h3 className="text-xl font-black text-white italic mb-2">{path.name}</h3>
                  <p className="text-xs text-slate-400">{path.description}</p>
                  <button 
                    disabled={rowLoading[path.id]}
                    onClick={(e) => handlePurge('learning_paths', path.id, e)} 
                    className={`absolute top-6 right-6 transition-all rounded-xl ${
                        confirmingId === path.id 
                            ? 'bg-amber-500 text-white p-2' 
                            : 'text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 p-2'
                    } disabled:opacity-30`}
                  >
                    {rowLoading[path.id] ? '...' : (confirmingId === path.id ? <span className="text-[10px] font-black px-2">CONFIRM?</span> : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>)}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'ideas' && (
            <div className="space-y-4">
              {dataList.map(idea => (
                <div key={idea.id} className="p-8 bg-white/5 border border-white/10 rounded-[2.5rem] flex justify-between items-start group">
                  <div>
                    <h3 className="text-lg font-black text-white">{idea.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{idea.description}</p>
                    <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded uppercase mt-3 inline-block">{idea.level}</span>
                  </div>
                  <button 
                    disabled={rowLoading[idea.id]}
                    onClick={(e) => handlePurge('project_idea_dump', idea.id, e)} 
                    className={`transition-all rounded-xl ${
                        confirmingId === idea.id 
                            ? 'bg-amber-500 text-white p-2' 
                            : 'text-slate-600 hover:text-rose-500 p-3 opacity-0 group-hover:opacity-100'
                    } disabled:opacity-30`}
                  >
                    {rowLoading[idea.id] ? '...' : (confirmingId === idea.id ? <span className="text-[10px] font-black px-2">CONFIRM?</span> : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>)}
                  </button>
                </div>
              ))}
            </div>
          )}

          {dataList.length === 0 && !loading && (
            <div className="p-32 text-center opacity-30 flex flex-col items-center gap-4">
               <div className="text-4xl">🛰️</div>
               <div className="text-xs font-black uppercase tracking-widest text-slate-500">Sector Records Sanitized / Empty</div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
