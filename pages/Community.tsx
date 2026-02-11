
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export const Community: React.FC = () => {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showPostForm, setShowPostForm] = useState(false);
  
  // Form State
  const [newPost, setNewPost] = useState({ title: '', body: '', media_url: '', media_type: 'none' });
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUser(data.user));
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    const { data } = await supabase
      .from('community_posts')
      .select(`
        *,
        profiles:author_id (id, full_name, role, avatar_url),
        likes:community_likes(user_id),
        comments:community_comments(
          id, body, created_at,
          profiles:author_id (full_name, avatar_url)
        )
      `)
      .order('created_at', { ascending: false });
    if (data) setPosts(data);
    setLoading(false);
  };

  const publishBroadcast = async () => {
    if (!newPost.title || !newPost.body) return;
    setIsPublishing(true);
    
    // Auto-detect media type if URL is provided
    let mType = newPost.media_type;
    if (newPost.media_url && mType === 'none') {
      mType = newPost.media_url.match(/\.(jpeg|jpg|gif|png)$/) ? 'image' : 'video';
    }

    const { error } = await supabase.from('community_posts').insert({
      author_id: currentUser?.id,
      title: newPost.title,
      body: newPost.body,
      media_url: newPost.media_url,
      media_type: mType
    });

    if (!error) {
      setNewPost({ title: '', body: '', media_url: '', media_type: 'none' });
      setShowPostForm(false);
      fetchPosts();
    }
    setIsPublishing(false);
  };

  const handleLike = async (postId: string, hasLiked: boolean) => {
    if (hasLiked) {
      await supabase.from('community_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
    } else {
      await supabase.from('community_likes').insert({ post_id: postId, user_id: currentUser.id });
    }
    fetchPosts(); // Refresh for counts
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Permanent deletion of broadcast signal?')) return;
    const { error } = await supabase.from('community_posts').delete().eq('id', postId);
    if (!error) fetchPosts();
    else alert('Unauthorized or system error.');
  };

  return (
    <div className="p-12 space-y-12 animate-in fade-in duration-700 max-w-5xl mx-auto">
      <header className="flex items-center justify-between border-b border-white/5 pb-8">
        <div>
          <h1 className="text-6xl font-black text-white italic tracking-tighter">NETWORK <span className="text-cyan-400">HUB</span></h1>
          <p className="text-slate-500 font-bold tracking-[0.3em] uppercase text-[10px] mt-2">Collective Intelligence Protocol Active</p>
        </div>
        <button 
          onClick={() => setShowPostForm(!showPostForm)} 
          className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-cyan-500/20"
        >
          {showPostForm ? 'Abort Mission' : 'Initialize Broadcast'}
        </button>
      </header>

      {showPostForm && (
        <div className="glass-card p-10 rounded-[3rem] border-cyan-400/30 space-y-6 shadow-2xl animate-in slide-in-from-top-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <input 
              placeholder="Signal Heading 📡" 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-lg font-bold outline-none focus:border-cyan-400 transition-all" 
              value={newPost.title} 
              onChange={e => setNewPost({...newPost, title: e.target.value})} 
            />
            <div className="flex gap-4">
              <input 
                placeholder="Media URL (Image/Video Link) 🖼️" 
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-sm outline-none focus:border-cyan-400" 
                value={newPost.media_url} 
                onChange={e => setNewPost({...newPost, media_url: e.target.value})} 
              />
              <select 
                className="bg-white/5 border border-white/10 rounded-2xl p-5 text-white text-xs font-black uppercase tracking-widest outline-none"
                value={newPost.media_type}
                onChange={e => setNewPost({...newPost, media_type: e.target.value})}
              >
                <option value="none">Auto</option>
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
          </div>
          <textarea 
            placeholder="What's the status of the architect? (Markdown & Emojis supported) 🧠✨" 
            rows={5} 
            className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-white text-md outline-none focus:border-cyan-400 resize-none font-medium leading-relaxed" 
            value={newPost.body} 
            onChange={e => setNewPost({...newPost, body: e.target.value})} 
          />
          <div className="flex justify-end gap-4 pt-4">
            <button 
              onClick={publishBroadcast} 
              disabled={isPublishing || !newPost.title} 
              className="px-12 py-5 bg-white text-slate-950 rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] hover:bg-cyan-400 transition-all disabled:opacity-30"
            >
              {isPublishing ? 'Transmitting...' : 'Confirm Broadcast'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-10">
        {loading ? (
          <div className="p-32 text-center">
            <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <p className="uppercase font-black text-slate-600 text-xs tracking-widest">Syncing with Node Network...</p>
          </div>
        ) : (
          posts.map(post => {
            const hasLiked = post.likes?.some((l: any) => l.user_id === currentUser?.id);
            const canDelete = currentUser?.id === post.author_id || currentUser?.user_metadata?.role === 'admin' || currentUser?.user_metadata?.role === 'faculty';
            
            return (
              <div key={post.id} className="glass-card rounded-[3.5rem] border-white/5 overflow-hidden flex flex-col group">
                {/* Post Header */}
                <div className="p-10 pb-6 flex justify-between items-start">
                  <div className="flex items-center gap-5">
                    <img src={post.profiles?.avatar_url || `https://i.pravatar.cc/150?u=${post.author_id}`} className="w-14 h-14 rounded-2xl border-2 border-white/5 group-hover:border-cyan-400/50 transition-all" alt="" />
                    <div>
                      <div className="text-xl font-black text-white tracking-tight">{post.profiles?.full_name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] font-black text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-md uppercase tracking-widest">{post.profiles?.role}</span>
                        <span className="text-[9px] text-slate-600 font-mono italic">Sector Sync: {new Date(post.created_at).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>
                  {canDelete && (
                    <button onClick={() => handleDelete(post.id)} className="p-3 text-slate-700 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  )}
                </div>

                {/* Post Content */}
                <div className="px-10 space-y-6 mb-8">
                  <h3 className="text-3xl font-black text-white group-hover:text-cyan-400 transition-colors leading-tight">{post.title}</h3>
                  <p className="text-lg text-slate-300 leading-relaxed font-medium whitespace-pre-wrap">{post.body}</p>
                </div>

                {/* Media Section */}
                {post.media_url && (
                  <div className="px-10 mb-8">
                    {post.media_type === 'image' || post.media_url.match(/\.(jpeg|jpg|gif|png)$/) ? (
                      <div className="rounded-[2.5rem] overflow-hidden border border-white/5">
                        <img src={post.media_url} className="w-full h-auto max-h-[600px] object-cover" alt="Broadcast Media" />
                      </div>
                    ) : (
                      <div className="rounded-[2.5rem] overflow-hidden border border-white/5 aspect-video bg-black">
                        <iframe 
                          src={post.media_url.replace('watch?v=', 'embed/').replace('loom.com/share/', 'loom.com/embed/')}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Interaction Footer */}
                <div className="px-10 py-8 border-t border-white/5 bg-white/[0.02] flex items-center gap-10">
                   <button 
                     onClick={() => handleLike(post.id, hasLiked)} 
                     className={`flex items-center gap-3 group/like transition-all ${hasLiked ? 'text-rose-500 scale-110' : 'text-slate-500 hover:text-rose-500'}`}
                   >
                     <svg className={`w-7 h-7 ${hasLiked ? 'fill-current' : 'fill-none'}`} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                       <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                     </svg>
                     <span className="text-sm font-black tracking-widest">{post.likes?.length || 0} LIKES</span>
                   </button>

                   <div className="flex items-center gap-3 text-slate-500">
                     <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                       <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                     </svg>
                     <span className="text-sm font-black tracking-widest">{post.comments?.length || 0} SIGNALS</span>
                   </div>
                </div>

                {/* Embedded Comment Stream */}
                {post.comments?.length > 0 && (
                  <div className="px-10 pb-10 space-y-4 pt-6 bg-black/20 border-t border-white/5">
                    {post.comments.map((comment: any) => (
                      <div key={comment.id} className="flex gap-4 group/comment">
                        <img src={comment.profiles?.avatar_url} className="w-8 h-8 rounded-lg" alt="" />
                        <div className="flex-1 bg-white/5 rounded-2xl p-4 border border-white/5 group-hover/comment:border-cyan-400/20 transition-all">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-black text-white">{comment.profiles?.full_name}</span>
                            <span className="text-[8px] text-slate-600 font-mono">{new Date(comment.created_at).toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs text-slate-400 font-medium">{comment.body}</p>
                        </div>
                      </div>
                    ))}
                    <div className="pt-4">
                      <CommentInput postId={post.id} onCommented={fetchPosts} />
                    </div>
                  </div>
                )}
                {post.comments?.length === 0 && (
                   <div className="px-10 pb-10 pt-4 bg-black/20">
                     <CommentInput postId={post.id} onCommented={fetchPosts} />
                   </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  );
};

const CommentInput = ({ postId, onCommented }: { postId: string, onCommented: () => void }) => {
  const [val, setVal] = useState('');
  const [loading, setLoading] = useState(false);

  const postComment = async () => {
    if (!val) return;
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('community_comments').insert({
      post_id: postId,
      author_id: user?.id,
      body: val
    });
    if (!error) {
      setVal('');
      onCommented();
    }
    setLoading(false);
  };

  return (
    <div className="flex gap-4">
      <input 
        type="text" 
        placeholder="Broadcast feedback... ⚡" 
        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-cyan-400" 
        value={val}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && postComment()}
      />
      <button 
        disabled={loading} 
        onClick={postComment} 
        className="px-6 bg-white text-slate-950 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-cyan-400 transition-colors"
      >
        Send
      </button>
    </div>
  );
};
