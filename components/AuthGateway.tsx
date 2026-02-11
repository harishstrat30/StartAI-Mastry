
import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export const AuthGateway: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [verificationSent, setVerificationSent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: { full_name: fullName }
          }
        });
        if (signUpError) throw signUpError;
        setVerificationSent(true);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (verificationSent) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative">
        <div className="glass-card w-full max-w-md p-10 rounded-[3rem] border-cyan-500/30 text-center space-y-8 animate-in zoom-in-95">
          <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center mx-auto border border-cyan-500/30 animate-pulse">
            <svg className="w-10 h-10 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-white tracking-tight uppercase italic">Verify Identity</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              An encryption key has been sent to <span className="text-cyan-400 font-bold">{email}</span>. 
              Please verify your email to initialize your Architect profile.
            </p>
          </div>
          <button 
            onClick={() => { setVerificationSent(false); setIsLogin(true); }}
            className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-6 relative overflow-hidden">
      <div className="mesh-bg opacity-40"></div>
      
      <div className="glass-card w-full max-w-md p-8 md:p-12 rounded-[2.5rem] md:rounded-[3.5rem] border-indigo-500/20 shadow-2xl relative z-10">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-tr from-indigo-600 to-purple-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-500/40 animate-float">
            <span className="text-white font-black text-3xl italic">N8</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight uppercase italic">
            {isLogin ? 'Initialize' : 'Register'} Protocol
          </h2>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em] mt-2">
            Secure Terminal Access v4.0.1
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold text-center">
            SYSTEM_ERROR_CODE: {error.toUpperCase()}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-5">
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4">Architect Name</label>
              <input 
                required
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500 transition-all"
                placeholder="Ex: John Matrix"
              />
            </div>
          )}
          
          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4">Neural ID (Email)</label>
            <input 
              required
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500 transition-all"
              placeholder="id@n8n.io"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4">Access Key</label>
            <input 
              required
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500 transition-all font-mono"
              placeholder="••••••••"
            />
          </div>

          <button 
            disabled={loading}
            className="w-full py-5 bg-white text-slate-950 rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] shadow-xl hover:bg-indigo-400 transition-all disabled:opacity-50"
          >
            {loading ? 'Processing...' : isLogin ? 'Authorize Access' : 'Create Profile'}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-white/5 pt-6">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-white transition-colors"
          >
            {isLogin ? 'No Neural ID? Create One' : 'Verified Architect? Access Terminal'}
          </button>
        </div>
      </div>
    </div>
  );
};
