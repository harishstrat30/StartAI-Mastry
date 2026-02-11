
import React, { useState, useEffect } from 'react';
import { PEER_MASTERY_CRITERIA } from '../constants';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';

export const PeerReviewPortal: React.FC = () => {
  const [peers, setPeers] = useState<Profile[]>([]);
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>(
    Object.fromEntries(PEER_MASTERY_CRITERIA.map(c => [c, 5]))
  );
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPeers = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user?.id)
        .eq('role', 'student');
      
      if (data) setPeers(data);
      setLoading(false);
    };
    fetchPeers();
  }, []);

  const selectedPeer = peers.find(p => p.id === selectedPeerId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from('peer_evaluations').insert({
      reviewer_id: user?.id,
      reviewee_id: selectedPeerId,
      scores: scores,
      feedback: feedback
    });

    if (error) {
      alert('Transmission failed: ' + error.message);
    } else {
      alert('Peer Evaluation logged. Integrity verified.');
      setSelectedPeerId(null);
      setFeedback('');
    }
    setIsSubmitting(false);
  };

  if (loading) return <div className="p-20 text-center text-slate-500 uppercase font-black text-xs tracking-widest animate-pulse">Scanning Cohort Network...</div>;

  return (
    <div className="p-12 space-y-12 animate-in fade-in duration-700">
      <header className="space-y-4">
        <h1 className="text-5xl font-black text-white tracking-tighter italic">COHORT <span className="text-purple-500">TRUST</span></h1>
        <p className="text-slate-400 font-medium">Cross-verify technical signals within the architect network.</p>
      </header>

      {!selectedPeerId ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {peers.map(peer => (
            <div 
              key={peer.id} 
              onClick={() => setSelectedPeerId(peer.id)}
              className="glass-card p-8 rounded-[2rem] cursor-pointer group hover:border-purple-500/40 transition-all flex items-center gap-6"
            >
              <img src={peer.avatar_url || `https://i.pravatar.cc/150?u=${peer.id}`} className="w-16 h-16 rounded-2xl group-hover:rotate-6 transition-transform" alt="" />
              <div>
                <h3 className="text-lg font-black text-white">{peer.full_name}</h3>
                <div className="mt-2 text-[10px] font-black text-purple-400 uppercase tracking-widest">Begin Review</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto glass-card p-12 rounded-[3rem] space-y-12">
          <div className="flex items-center justify-between border-b border-white/5 pb-8">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setSelectedPeerId(null)} className="text-slate-500 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <h2 className="text-2xl font-black text-white tracking-tight">Reviewing {selectedPeer?.full_name}</h2>
            </div>
          </div>

          <div className="space-y-10">
            {PEER_MASTERY_CRITERIA.map(criteria => (
              <div key={criteria} className="space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{criteria}</span>
                  <span className="text-2xl font-black text-purple-400">{scores[criteria]}</span>
                </div>
                <input 
                  type="range" min="0" max="10" 
                  value={scores[criteria]} 
                  onChange={(e) => setScores(p => ({...p, [criteria]: parseInt(e.target.value)}))}
                  className="w-full h-1 bg-white/5 accent-purple-500 rounded-full appearance-none cursor-pointer"
                />
              </div>
            ))}
          </div>

          <textarea 
            required
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-white text-sm outline-none focus:border-purple-500"
            placeholder="Detail technical leadership observed..."
            rows={4}
          />

          <button 
            disabled={isSubmitting}
            className="w-full py-5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-[0.3em] shadow-xl shadow-purple-500/20"
          >
            {isSubmitting ? 'Submitting...' : 'Confirm Peer Audit'}
          </button>
        </form>
      )}
    </div>
  );
};
