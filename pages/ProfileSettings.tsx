
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types';

export const ProfileSettings: React.FC = () => {
  const [profile, setProfile] = useState<Partial<Profile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) setProfile(data);
    }
    setLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!e.target.files || e.target.files.length === 0) return;
      
      const file = e.target.files[0];
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload image to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setProfile(prev => ({ ...prev, avatar_url: publicUrl }));
      setMessage('New avatar uploaded. Save to confirm.');
    } catch (error: any) {
      setMessage('Upload Failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        github_link: profile.github_link,
        avatar_url: profile.avatar_url,
        bio: profile.bio
      })
      .eq('id', user?.id);

    if (error) {
      setMessage('Update Failed: ' + error.message);
    } else {
      setMessage('Identity Updated Successfully.');
      setTimeout(() => setMessage(''), 3000);
    }
    setSaving(false);
  };

  if (loading) return <div className="p-20 text-center animate-pulse text-slate-500 font-black uppercase tracking-widest text-xs">Scanning Neural ID...</div>;

  return (
    <div className="p-4 md:p-12 max-w-4xl mx-auto space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-5xl font-black text-white italic tracking-tighter">ARCHITECT <span className="text-indigo-400">IDENTITY</span></h1>
        <p className="text-slate-500 font-medium uppercase text-[10px] tracking-[0.2em]">Configure your professional mastery signature.</p>
      </header>

      <form onSubmit={handleUpdate} className="glass-card p-6 md:p-12 rounded-[2rem] md:rounded-[3rem] space-y-8">
        <div className="flex flex-col md:flex-row gap-10 items-center border-b border-white/5 pb-10">
          <div className="relative group">
            <img 
              src={profile.avatar_url || `https://i.pravatar.cc/150?u=${profile.id}`} 
              className="w-32 h-32 rounded-[2rem] border-2 border-indigo-500/50 shadow-2xl group-hover:scale-105 transition-transform object-cover" 
              alt="Avatar"
            />
            <button 
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 bg-indigo-600 p-3 rounded-xl shadow-lg border border-white/10 hover:bg-indigo-500 transition-colors"
            >
              {uploading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
              )}
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileUpload} 
            />
          </div>
          <div className="flex-1 space-y-4 w-full">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Avatar Logic</label>
            <p className="text-[10px] text-slate-400 italic">Select an image from your device to overwrite current Neural ID visual.</p>
            <input 
              type="text" 
              readOnly
              value={profile.avatar_url || 'No custom signature detected.'} 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-slate-500 text-[10px] font-mono truncate"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Full Name</label>
            <input 
              required
              type="text" 
              value={profile.full_name || ''} 
              onChange={e => setProfile({...profile, full_name: e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Comm-Link (Phone)</label>
            <input 
              type="tel" 
              value={profile.phone_number || ''} 
              onChange={e => setProfile({...profile, phone_number: e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">GitHub Link</label>
            <input 
              type="url" 
              value={profile.github_link || ''} 
              onChange={e => setProfile({...profile, github_link: e.target.value})}
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500" 
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Neural Node (Email)</label>
            <input 
              disabled
              type="email" 
              value="Verified Encrypted Stream" 
              className="w-full bg-white/5 border border-white/5 rounded-2xl p-4 text-slate-600 text-[10px] uppercase font-black tracking-widest cursor-not-allowed italic" 
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Architect Bio</label>
          <textarea 
            rows={4}
            value={profile.bio || ''} 
            onChange={e => setProfile({...profile, bio: e.target.value})}
            className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-white text-sm outline-none focus:border-indigo-500" 
            placeholder="Describe your automation philosophy..."
          />
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-6">
          <p className={`text-[10px] font-black uppercase tracking-widest transition-opacity ${message ? 'opacity-100' : 'opacity-0'} ${message.includes('Successfully') ? 'text-emerald-400' : 'text-rose-400'}`}>
            {message}
          </p>
          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            <button 
              disabled={saving || uploading}
              type="submit"
              className="w-full md:w-auto px-12 py-5 bg-white text-slate-950 rounded-3xl font-black uppercase tracking-[0.2em] text-[10px] hover:bg-indigo-400 transition-all shadow-xl shadow-indigo-400/10 active:scale-95 disabled:opacity-50"
            >
              {saving ? 'Encrypting...' : 'Update Identity'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
