
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ProjectIdea, Profile, ProjectIdeaComment } from '../types';

const STATUS_OPTIONS = ['Idea', 'Planning', 'InProgress', 'Inblock', 'Live', 'Rework', 'Completed'];

export const IdeaDump: React.FC = () => {
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [editingIdea, setEditingIdea] = useState<Partial<ProjectIdea> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [isCommenting, setIsCommenting] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchIdeas();
    initUser();
  }, []);

  const initUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setCurrentUser(user);
    if (user) {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setUserProfile(prof);
    }
  };

  const fetchIdeas = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('project_idea_dump')
        .select(`
          *,
          profiles:user_id(full_name, avatar_url),
          comments:project_idea_comments(
            id, idea_id, body, created_at, user_id,
            profiles:user_id(full_name, avatar_url)
          )
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setIdeas(data || []);
    } catch (err) {
      console.error("Fetch ideas failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (idea: Partial<ProjectIdea> | null = null) => {
    setEditingIdea(idea || {
      title: '',
      description: '',
      resources: '',
      status: 'Idea',
      completion_percent: 0,
      tools_platforms: '',
      skills_required: '',
      blockers: '',
      points: 0
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIdea?.title || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const payload = {
        ...editingIdea,
        user_id: editingIdea.id ? editingIdea.user_id : currentUser.id
      };

      // Clean up fields before sending to Supabase
      delete (payload as any).profiles;
      delete (payload as any).comments;

      const { error } = await supabase
        .from('project_idea_dump')
        .upsert(payload);

      if (error) throw error;
      
      setIsModalOpen(false);
      fetchIdeas();
    } catch (err: any) {
      alert("Transmission failed: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Confirm blueprint deletion?")) return;
    const { error } = await supabase.from('project_idea_dump').delete().eq('id', id);
    if (!error) fetchIdeas();
  };

  const handlePostComment = async (ideaId: string) => {
    const body = newComment[ideaId]?.trim();
    if (!body || isCommenting[ideaId]) return;

    setIsCommenting(prev => ({ ...prev, [ideaId]: true }));
    try {
      const { error } = await supabase
        .from('project_idea_comments')
        .insert({
          idea_id: ideaId,
          user_id: currentUser.id,
          body
        });
      
      if (error) throw error;

      setNewComment(prev => ({ ...prev, [ideaId]: '' }));
      await fetchIdeas();
    } catch (err: any) {
      alert("Feedback transmission failed: " + err.message);
    } finally {
      setIsCommenting(prev => ({ ...prev, [ideaId]: false }));
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Sanitize this feedback entry?")) return;
    try {
      const { error } = await supabase
        .from('project_idea_comments')
        .delete()
        .eq('id', commentId);
      if (error) throw error;
      await fetchIdeas();
    } catch (err: any) {
      alert("Sanitization failed: " + err.message);
    }
  };

  const isAdmin = userProfile?.role === 'admin' || userProfile?.role === 'faculty';

  return (
    <div className="p-4 md:p-12 space-y-12 animate-in fade-in duration-700 pb-40">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-white/5 pb-10">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
            Collaborative Brain-Dump Active
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white italic tracking-tighter uppercase">IDEA <span className="text-indigo-400">VAULT</span></h1>
          <p className="text-slate-500 font-medium">Log your logic blueprints. Peer ideas are open for inspection and critique.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="px-10 py-5 bg-white text-slate-950 rounded-[2rem] font-black uppercase text-[10px] tracking-[0.3em] shadow-xl shadow-indigo-500/10 hover:bg-indigo-400 hover:text-white transition-all active:scale-95"
        >
          Initialize Idea
        </button>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {loading ? (
          <div className="col-span-full py-32 text-center opacity-30">
            <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-[10px] font-black uppercase tracking-widest">Synchronizing Vault Data...</p>
          </div>
        ) : ideas.length === 0 ? (
          <div className="col-span-full py-32 text-center opacity-30 glass-card rounded-[3rem] border-dashed border-white/10">
            <p className="text-[10px] font-black uppercase tracking-[0.5em] mb-4">No Ideas in Sector</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto italic">"Every great automation starts as a chaotic idea."</p>
          </div>
        ) : (
          ideas.map(idea => {
            const isOwner = idea.user_id === currentUser?.id;
            const canEdit = isOwner || isAdmin;
            
            return (
              <div key={idea.id} className="glass-card p-8 rounded-[3rem] border border-white/5 group hover:border-indigo-500/30 transition-all flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <img src={idea.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${idea.user_id}`} className="w-10 h-10 rounded-xl border border-white/10 object-cover" alt="" />
                      <div>
                        <div className="text-[9px] text-slate-500 font-mono italic">Created by {idea.profiles?.full_name || 'Architect'}</div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-indigo-400">{idea.status} Protocol</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                       {canEdit && (
                         <button onClick={() => handleOpenModal(idea)} className="p-2 text-slate-500 hover:text-white transition-all bg-white/5 rounded-lg border border-white/5 hover:border-indigo-500/30">
                           <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                         </button>
                       )}
                       {canEdit && (
                         <button onClick={() => handleDelete(idea.id)} className="p-2 text-slate-500 hover:text-rose-500 transition-all bg-white/5 rounded-lg border border-white/5 hover:border-rose-500/30">
                           <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                         </button>
                       )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-white italic tracking-tight">{idea.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed line-clamp-3">{idea.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-6">
                    <div>
                      <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Tools & Platform</span>
                      <p className="text-[10px] text-indigo-400 font-bold truncate">{idea.tools_platforms || 'Unspecified'}</p>
                    </div>
                    <div>
                      <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Mastery Points</span>
                      <p className="text-[10px] text-emerald-400 font-bold truncate">{idea.points} / 100</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[8px] font-black text-slate-600 uppercase tracking-widest">
                       <span>Clearance Progress</span>
                       <span className="text-white">{idea.completion_percent}%</span>
                    </div>
                    <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
                       <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-1000" style={{ width: `${idea.completion_percent}%` }} />
                    </div>
                  </div>
                </div>

                {idea.blockers && (
                  <div className="mt-6 bg-rose-500/5 border border-rose-500/10 p-4 rounded-2xl">
                    <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-2 mb-1">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      Active Blocker
                    </span>
                    <p className="text-[10px] text-slate-400 font-medium italic">{idea.blockers}</p>
                  </div>
                )}

                {/* Comment Section */}
                <div className="mt-10 pt-8 border-t border-white/5 space-y-6">
                   <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                      Blueprint Critiques ({idea.comments?.length || 0})
                   </h4>

                   <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                      {idea.comments?.length === 0 ? (
                        <p className="text-[10px] text-slate-600 font-black italic text-center py-4">No peer feedback transmitted.</p>
                      ) : (
                        idea.comments?.map(comment => (
                          <div key={comment.id} className="flex gap-4 group/comment">
                             <img src={comment.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${comment.user_id}`} className="w-8 h-8 rounded-lg border border-white/10" alt="" />
                             <div className="flex-1 bg-white/5 p-3 rounded-2xl border border-white/5 group-hover/comment:border-indigo-500/20 transition-all relative">
                                <div className="flex justify-between items-center mb-1">
                                   <span className="text-[9px] font-black text-indigo-400 uppercase tracking-tight">{comment.profiles?.full_name}</span>
                                   <div className="flex items-center gap-2">
                                      <span className="text-[7px] text-slate-600 font-mono italic">{new Date(comment.created_at).toLocaleDateString()}</span>
                                      {(comment.user_id === currentUser?.id || isAdmin) && (
                                        <button onClick={() => handleDeleteComment(comment.id)} className="opacity-0 group-hover/comment:opacity-100 text-rose-500 hover:scale-110 transition-all">
                                           <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                      )}
                                   </div>
                                </div>
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed">{comment.body}</p>
                             </div>
                          </div>
                        ))
                      )}
                   </div>

                   <div className="pt-4 flex gap-3">
                      <input 
                        type="text" 
                        placeholder="Add technical feedback..." 
                        value={newComment[idea.id] || ''}
                        onChange={e => setNewComment(prev => ({ ...prev, [idea.id]: e.target.value }))}
                        onKeyDown={e => e.key === 'Enter' && handlePostComment(idea.id)}
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-indigo-500 transition-all"
                      />
                      <button 
                        disabled={isCommenting[idea.id] || !newComment[idea.id]?.trim()}
                        onClick={() => handlePostComment(idea.id)}
                        className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-500 transition-all shadow-lg active:scale-95 disabled:opacity-30"
                      >
                        {isCommenting[idea.id] ? '...' : 'Send'}
                      </button>
                   </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Idea Modal */}
      {isModalOpen && editingIdea && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="glass-card w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[3.5rem] p-10 md:p-14 border-white/10 shadow-2xl custom-scrollbar relative">
            <button 
              onClick={() => setIsModalOpen(false)} 
              className="absolute top-8 right-8 text-slate-500 hover:text-white transition-colors"
            >
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>

            <header className="mb-10 space-y-2">
               <h2 className="text-4xl font-black text-white italic tracking-tighter uppercase">IDEA <span className="text-indigo-400">ENGINE</span></h2>
               <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Blueprint Configuration Terminal</p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Blueprint Title</label>
                  <input 
                    required
                    value={editingIdea.title}
                    onChange={e => setEditingIdea({...editingIdea, title: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white outline-none focus:border-indigo-500 transition-all font-bold" 
                    placeholder="e.g., Automated Supply Chain Auditor" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Operational Status</label>
                  <select 
                    value={editingIdea.status}
                    onChange={e => setEditingIdea({...editingIdea, status: e.target.value as any})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white outline-none focus:border-indigo-500 transition-all"
                  >
                    {STATUS_OPTIONS.map(opt => <option key={opt} value={opt} className="bg-slate-950">{opt}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Blueprint Description</label>
                <textarea 
                  rows={3}
                  value={editingIdea.description}
                  onChange={e => setEditingIdea({...editingIdea, description: e.target.value})}
                  className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-white text-sm outline-none focus:border-indigo-500 transition-all resize-none" 
                  placeholder="Describe the high-level architecture and mission..." 
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Tools & Platforms</label>
                    <input 
                      value={editingIdea.tools_platforms}
                      onChange={e => setEditingIdea({...editingIdea, tools_platforms: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-indigo-500 transition-all" 
                      placeholder="n8n, PostgreSQL, OpenAI..." 
                    />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Completion Index (%)</label>
                    <input 
                      type="range" min="0" max="100"
                      value={editingIdea.completion_percent}
                      onChange={e => setEditingIdea({...editingIdea, completion_percent: parseInt(e.target.value)})}
                      className="w-full h-2 bg-slate-800 rounded-full appearance-none cursor-pointer accent-indigo-500 mt-4" 
                    />
                    <div className="text-right text-[10px] font-black text-indigo-400 mt-2">{editingIdea.completion_percent}%</div>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Mastery Points (Admin Only)</label>
                    <input 
                      disabled={!isAdmin}
                      type="number" min="0" max="100"
                      value={editingIdea.points}
                      onChange={e => setEditingIdea({...editingIdea, points: parseInt(e.target.value)})}
                      className={`w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white font-black outline-none focus:border-indigo-500 transition-all ${!isAdmin ? 'opacity-30 cursor-not-allowed' : ''}`} 
                    />
                    {!isAdmin && <p className="text-[8px] text-slate-600 italic mt-1 ml-4">Only Faculty Command can assign points.</p>}
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Skills Required</label>
                    <input 
                      value={editingIdea.skills_required}
                      onChange={e => setEditingIdea({...editingIdea, skills_required: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-indigo-500 transition-all" 
                      placeholder="Complex JSON manipulation, API auth..." 
                    />
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Blueprint Resources (URLs)</label>
                    <textarea 
                      rows={2}
                      value={editingIdea.resources}
                      onChange={e => setEditingIdea({...editingIdea, resources: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-xs outline-none focus:border-indigo-500 transition-all resize-none" 
                      placeholder="Docs, Git repos, Loom links..." 
                    />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Active Blockers</label>
                    <textarea 
                      rows={2}
                      value={editingIdea.blockers}
                      onChange={e => setEditingIdea({...editingIdea, blockers: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-xs outline-none focus:border-rose-500 transition-all resize-none" 
                      placeholder="What node is failing? What logic is unclear?" 
                    />
                 </div>
              </div>

              <div className="pt-6">
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-5 bg-white text-slate-950 rounded-[2.5rem] font-black uppercase text-[11px] tracking-[0.3em] hover:bg-indigo-500 hover:text-white transition-all shadow-2xl active:scale-95 disabled:opacity-30"
                >
                  {isSubmitting ? 'Transmitting...' : (editingIdea.id ? 'Sync Protocol Update' : 'Initialize Blueprint Entry')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
