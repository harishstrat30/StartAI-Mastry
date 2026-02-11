
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export const ProjectLibrary: React.FC = () => {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);

  useEffect(() => {
    fetchSubmissions();
    supabase.auth.getUser().then(async ({ data }) => {
      setCurrentUser(data.user);
      if (data.user) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
        setCurrentUserProfile(prof);
      }
    });
  }, []);

  const fetchSubmissions = async () => {
    const { data } = await supabase
      .from('project_submissions')
      .select('*, profiles:user_id (full_name, avatar_url, role, github_link)')
      .order('created_at', { ascending: false });
    if (data) setSubmissions(data);
    setLoading(false);
  };

  const fetchComments = async (projectId: string) => {
    const { data } = await supabase
      .from('project_comments')
      .select('*, profiles:author_id (full_name, avatar_url)')
      .eq('project_submission_id', projectId)
      .order('created_at', { ascending: true });
    if (data) setComments(data);
  };

  const handleSelectProject = (project: any) => {
    setSelectedProject(project);
    fetchComments(project.id);
  };

  const postComment = async () => {
    if (!comment) return;
    const { error } = await supabase.from('project_comments').insert({
      project_submission_id: selectedProject.id,
      author_id: currentUser?.id,
      body: comment
    });
    if (!error) {
      setComment('');
      fetchComments(selectedProject.id);
    }
  };

  const handleEdit = (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    window.dispatchEvent(new CustomEvent('navigate', { 
      detail: { screen: 'submit', data: project } 
    }));
  };

  const handleDelete = async (e: React.MouseEvent, project: any) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to permanently delete this project blueprint? This cannot be undone.")) return;
    
    const { error } = await supabase
      .from('project_submissions')
      .delete()
      .eq('id', project.id);
    
    if (error) {
      alert("Delete failed: " + error.message);
    } else {
      alert("Blueprint purged from vault.");
      if (selectedProject?.id === project.id) {
        setSelectedProject(null);
      }
      fetchSubmissions();
    }
  };

  const isOwnerOrAdmin = (project: any) => {
    return currentUser?.id === project.user_id || currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'faculty';
  };

  if (selectedProject) {
    return (
      <div className="p-4 md:p-12 max-w-6xl mx-auto space-y-8 md:space-y-12 animate-in zoom-in-95 duration-500 pb-40">
        <header className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setSelectedProject(null)} className="p-3 bg-white/5 rounded-2xl hover:bg-white/10 text-white transition-all">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <div className="flex-1 overflow-hidden">
              <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Architecture Dossier</div>
              <h1 className="text-2xl md:text-4xl font-black text-white truncate break-words">{selectedProject.definition?.objective || 'Unnamed Blueprint'}</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 md:ml-auto">
            {isOwnerOrAdmin(selectedProject) && (
              <>
                <button 
                  onClick={(e) => handleEdit(e, selectedProject)}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-indigo-500 transition-all whitespace-nowrap"
                >
                  Edit Blueprint
                </button>
                <button 
                  onClick={(e) => handleDelete(e, selectedProject)}
                  className="px-6 py-3 bg-rose-600/10 border border-rose-500/30 text-rose-500 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-rose-600 hover:text-white transition-all whitespace-nowrap"
                >
                  Purge Blueprint
                </button>
              </>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
          <div className="lg:col-span-2 space-y-8">
            <section className="glass-card p-6 md:p-10 rounded-[2.5rem] md:rounded-[3rem] space-y-8">
              <h2 className="text-xl font-black text-white border-b border-white/5 pb-4 uppercase tracking-tighter italic">Concept Spine Logic</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10">
                {Object.entries(selectedProject.spine || {}).map(([key, val]: any) => (
                  <div key={key} className="space-y-2 group">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest group-hover:text-indigo-400 transition-colors">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </span>
                    <p className="text-sm text-slate-300 font-medium leading-relaxed break-words overflow-hidden">
                      {val || <span className="text-slate-700 italic">No entry provided</span>}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass-card p-6 md:p-10 rounded-[2.5rem] md:rounded-[3rem] space-y-8">
              <h2 className="text-xl font-black text-white border-b border-white/5 pb-4 uppercase tracking-tighter italic">Critical Reflection</h2>
              <p className="text-sm md:text-md text-slate-300 italic leading-relaxed break-words overflow-hidden bg-white/5 p-6 rounded-2xl border border-white/5">
                "{selectedProject.reflection || 'No reflection logged.'}"
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <a href={selectedProject.loom_url} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-4 px-8 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-600/20 hover:scale-[1.02] transition-transform">Watch Video Proof</a>
                {selectedProject.profiles?.github_link && (
                  <a href={selectedProject.profiles.github_link} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-4 px-8 bg-slate-800 text-white rounded-xl font-black text-[10px] uppercase tracking-widest border border-white/10 hover:bg-slate-700 transition-colors">Technical Repository</a>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <div className="glass-card p-8 rounded-[2.5rem] text-center space-y-6">
              <div className="relative inline-block">
                <img src={selectedProject.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${selectedProject.user_id}`} className="w-24 h-24 rounded-[2rem] mx-auto border-2 border-indigo-500 shadow-xl object-cover" alt="" />
                <div className="absolute -bottom-2 -right-2 bg-emerald-500 w-6 h-6 rounded-lg border-4 border-[#020617] flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-black text-white">{selectedProject.profiles?.full_name || 'Anonymous Architect'}</h3>
                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest px-3 py-1 bg-indigo-500/10 rounded-full border border-indigo-500/20 mt-2 inline-block">
                  {selectedProject.profiles?.role || 'authorized agent'}
                </span>
              </div>
            </div>

            <section className="glass-card p-8 rounded-[2.5rem] space-y-6">
              <h3 className="text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-3">
                <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                Protocol Feedback Stream
              </h3>
              <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {comments.length === 0 ? (
                  <p className="text-[10px] text-slate-600 font-black uppercase text-center py-8">No feedback transmitted yet.</p>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="space-y-2 bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-indigo-500/20 transition-all group">
                      <div className="flex items-center gap-2 mb-2">
                         <img src={c.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${c.author_id}`} className="w-6 h-6 rounded-lg object-cover" alt="" />
                         <span className="text-[10px] font-black text-white group-hover:text-indigo-400 transition-colors">{c.profiles?.full_name}</span>
                         <span className="ml-auto text-[8px] text-slate-600 font-mono italic">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed break-words">{c.body}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="pt-4 border-t border-white/5 space-y-4">
                 <textarea 
                   value={comment} 
                   onChange={e => setComment(e.target.value)} 
                   placeholder="Add technical critique..." 
                   className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-xs outline-none focus:border-indigo-500 transition-all resize-none" 
                   rows={3} 
                 />
                 <button onClick={postComment} className="w-full py-4 bg-white text-slate-950 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] hover:bg-indigo-400 transition-all active:scale-95 shadow-lg">Transmit Insight</button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-12 space-y-12 animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-white/5 pb-10">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-black text-white italic tracking-tighter uppercase">ARCHITECT <span className="text-indigo-400">LIBRARY</span></h1>
          <div className="max-w-2xl bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-3xl">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Vault Status: Authorized</h4>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              A collective repository of verified n8n logic architectures. Review peer 
              <span className="text-white"> Concept Spines</span> to sharpen your own design thinking and identify cross-domain patterns.
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading ? (
          <div className="col-span-full text-center p-32">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <div className="text-slate-600 font-black uppercase text-[10px] tracking-widest">Scanning Encrypted Vault...</div>
          </div>
        ) : submissions.length === 0 ? (
          <div className="col-span-full text-center p-32 opacity-30">
            <p className="text-slate-500 font-black uppercase text-xs tracking-widest">Library empty. No blueprints found.</p>
          </div>
        ) : (
          submissions.map(sub => (
            <div 
              key={sub.id} 
              onClick={() => handleSelectProject(sub)} 
              className="glass-card p-8 rounded-[3rem] group cursor-pointer hover:border-indigo-500/40 hover:translate-y-[-4px] transition-all flex flex-col justify-between h-[320px] shadow-2xl"
            >
              <div>
                <div className="flex justify-between items-start mb-6">
                  <div className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20 uppercase tracking-widest">STAGE 0{sub.stage_level || 1}</div>
                  <div className="flex gap-2">
                    {isOwnerOrAdmin(sub) && (
                      <div className="flex gap-1">
                        <button 
                          onClick={(e) => handleEdit(e, sub)}
                          className="px-3 py-1 bg-white text-slate-900 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-indigo-400 hover:text-white transition-all shadow-lg"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={(e) => handleDelete(e, sub)}
                          className="px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-lg text-[8px] font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all shadow-lg"
                        >
                          Del
                        </button>
                      </div>
                    )}
                    <div className="text-[8px] text-slate-600 font-mono italic p-1">{new Date(sub.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <h3 className="text-2xl font-black text-white group-hover:text-indigo-400 transition-colors tracking-tight leading-tight line-clamp-3">
                  {sub.definition?.objective || 'Untitled Blueprint'}
                </h3>
              </div>
              <div className="flex items-center gap-3 border-t border-white/5 pt-6">
                <img src={sub.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${sub.user_id}`} className="w-10 h-10 rounded-xl border border-white/10 object-cover shadow-sm" alt="" />
                <div className="flex-1 overflow-hidden text-left">
                   <div className="text-[11px] font-black text-white truncate">{sub.profiles?.full_name || 'Anonymous Architect'}</div>
                   <div className="text-[8px] text-slate-500 font-black uppercase tracking-widest">{sub.profiles?.role || 'authorized agent'}</div>
                </div>
                <div className="w-8 h-8 rounded-full border border-white/5 flex items-center justify-center text-slate-600 group-hover:text-indigo-400 group-hover:border-indigo-500/20 transition-all">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
