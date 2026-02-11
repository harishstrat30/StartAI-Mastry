
import React, { useState, useEffect, useRef } from 'react';
import { SpineForm } from '../components/SpineForm';
import { CONCEPT_SPINE_STEPS, STAGES } from '../constants';
import { supabase } from '../lib/supabase';
import { ProjectIdea, Profile, ProjectSubmission as IProjectSubmission } from '../types';

interface ProjectSubmissionProps {
  initialProject?: IProjectSubmission | null;
  onCancel?: () => void;
}

export const ProjectSubmission: React.FC<ProjectSubmissionProps> = ({ initialProject, onCancel }) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedStage, setSelectedStage] = useState(initialProject?.stage_level || 1);
  const [title, setTitle] = useState(initialProject?.definition?.objective || '');
  const [spineValues, setSpineValues] = useState<Record<string, string>>(initialProject?.spine || {});
  const [reflection, setReflection] = useState(initialProject?.reflection || '');
  const [loomUrl, setLoomUrl] = useState(initialProject?.loom_url || '');
  const [jsonFileUrl, setJsonFileUrl] = useState(initialProject?.json_file_url || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingJson, setIsUploadingJson] = useState(false);
  
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>(initialProject?.idea_id || '');
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchContext();
  }, []);

  // Sync if initialProject changes externally
  useEffect(() => {
    if (initialProject) {
      setSelectedStage(initialProject.stage_level);
      setTitle(initialProject.definition?.objective || '');
      setSpineValues(initialProject.spine || {});
      setReflection(initialProject.reflection || '');
      setLoomUrl(initialProject.loom_url || '');
      setJsonFileUrl(initialProject.json_file_url || '');
      setSelectedIdeaId(initialProject.idea_id || '');
    }
  }, [initialProject]);

  const fetchContext = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (prof) {
          setProfile(prof);
          if (!initialProject) setSelectedStage(prof.current_stage || 1);
          
          const { data: ideaData } = await supabase
            .from('project_idea_dump')
            .select('*')
            .or(`path_id.eq.${prof.path_id || '00000000-0000-0000-0000-000000000000'},path_id.is.null`);
          if (ideaData) setIdeas(ideaData);
        }
      }
    } catch (err) {
      console.error("Context fetch failed:", err);
    }
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      alert('Only .json workflow files are accepted.');
      return;
    }

    setIsUploadingJson(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const fileName = `${user?.id}-${Date.now()}.json`;
      const { error: uploadError } = await supabase.storage
        .from('workflows')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('workflows')
        .getPublicUrl(fileName);

      setJsonFileUrl(publicUrl);
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    } finally {
      setIsUploadingJson(false);
    }
  };

  const handleSpineChange = (key: string, value: string) => {
    setSpineValues(prev => ({ ...prev, [key]: value }));
  };

  const getValidationErrors = () => {
    const errors: string[] = [];
    const trimmedTitle = (title || "").trim();
    if (trimmedTitle.length < 3) errors.push(`Title too short (${trimmedTitle.length}/3 chars)`);
    const missingSpine = CONCEPT_SPINE_STEPS.filter(step => !spineValues[step.key]?.trim());
    if (missingSpine.length > 0) errors.push(`${missingSpine.length} spine steps incomplete`);
    if (reflection.trim().length < 10) errors.push("Reflection too short (min 10 chars)");
    if (!loomUrl || !loomUrl.includes('loom.com')) errors.push("Invalid Loom URL");
    if (!jsonFileUrl) errors.push("Workflow JSON protocol missing");
    return errors;
  };

  const validationErrors = getValidationErrors();
  const isReady = validationErrors.length === 0;

  const handleIdeaSelect = (ideaId: string) => {
    setSelectedIdeaId(ideaId);
    const idea = ideas.find(i => i.id === ideaId);
    if (idea) setTitle(idea.title);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const currentErrors = getValidationErrors();
    if (currentErrors.length > 0) {
      alert(`VALIDATION BLOCK:\n- ${currentErrors.join('\n- ')}`);
      return;
    }
    
    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Architect session expired. Please re-authenticate.");
      
      const payload: any = {
        user_id: user.id,
        path_id: profile?.path_id || null,
        idea_id: selectedIdeaId || null,
        stage_level: selectedStage,
        definition: { 
          objective: title, 
          successFactors: ["Verified Prototype", "Protocol Consistent"], 
          constraints: ["Resource Limited"] 
        },
        spine: spineValues,
        reflection,
        loom_url: loomUrl,
        json_file_url: jsonFileUrl,
        status: initialProject?.status || 'pending'
      };

      if (initialProject?.id) {
        payload.id = initialProject.id;
        // If it was "needs_fix", reset to "pending" on edit
        if (payload.status === 'needs_fix') payload.status = 'pending';
      }

      const { error } = await supabase
        .from('project_submissions')
        .upsert(payload);

      if (error) throw error;

      alert(initialProject ? 'SUCCESS: Project blueprint updated.' : 'SUCCESS: Project transmitted to Faculty for verification.');
      
      if (!initialProject) {
        setTitle('');
        setSpineValues({});
        setReflection('');
        setLoomUrl('');
        setJsonFileUrl('');
        setSelectedIdeaId('');
      } else if (onCancel) {
        onCancel();
      }
    } catch (err: any) {
      console.error("Transmission Error:", err);
      alert(`TRANSMISSION FAILED: ${err.message || "Unknown Network Error"}\n\nYour data has been preserved. Please correct and retry.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-12 space-y-8 md:space-y-12 animate-in slide-in-from-bottom-8 duration-700">
      <header className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="text-[10px] font-black text-indigo-400 border border-indigo-400/30 px-3 py-1 rounded-full uppercase tracking-widest bg-indigo-400/5">
              {initialProject ? 'Revision Protocol' : 'Deployment Protocol'}
             </div>
          </div>
          {onCancel && (
            <button onClick={onCancel} className="text-[10px] font-black text-slate-500 uppercase tracking-widest hover:text-white transition-colors">
              Discard Changes
            </button>
          )}
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight italic uppercase">
          {initialProject ? 'UPDATE' : 'DEPLOY'} <span className="text-indigo-400">{initialProject ? 'BLUEPRINT' : 'NEW PROJECT'}</span>
        </h1>
        <p className="text-slate-500 font-medium">Capture your architectural logic using the Concept Spine framework.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8 md:space-y-12 pb-48">
        <section className="glass-card p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Protocol Stage</label>
              <select 
                value={selectedStage}
                onChange={(e) => setSelectedStage(parseInt(e.target.value))}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500"
              >
                {STAGES.map(s => <option key={s.id} value={s.id} className="bg-slate-900">Level {s.level}: {s.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select From Idea Dump (Optional)</label>
              <select 
                value={selectedIdeaId}
                onChange={(e) => handleIdeaSelect(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500"
              >
                <option value="" className="bg-slate-900">-- Custom Architecture --</option>
                {ideas.map(i => <option key={i.id} value={i.id} className="bg-slate-900">{i.title} [{i.level}]</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Loom Walkthrough Proof</label>
              <input 
                required
                type="url" 
                value={loomUrl}
                onChange={(e) => setLoomUrl(e.target.value)}
                placeholder="https://loom.com/share/..." 
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Workflow Protocol (JSON)</label>
              <div 
                onClick={() => jsonInputRef.current?.click()}
                className={`w-full bg-white/5 border-2 border-dashed ${jsonFileUrl ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 hover:border-indigo-500/50'} rounded-2xl p-4 flex items-center justify-center cursor-pointer transition-all min-h-[58px]`}
              >
                {isUploadingJson ? (
                  <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                ) : jsonFileUrl ? (
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Protocol Uploaded
                  </span>
                ) : (
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Attach .json Workflow</span>
                )}
              </div>
              <input ref={jsonInputRef} type="file" accept=".json" onChange={handleJsonUpload} className="hidden" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Project Title</label>
              <span className={`text-[9px] font-black uppercase ${title.trim().length >= 3 ? 'text-indigo-400' : 'text-rose-400'}`}>
                {title.trim().length} / 3 chars min
              </span>
            </div>
            <input 
              required
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Autonomous Sales Pipeline" 
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500" 
            />
          </div>
        </section>

        <section className="glass-card p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem]">
          <SpineForm values={spineValues} onChange={handleSpineChange} />
        </section>

        <section className="glass-card p-6 md:p-10 rounded-[2rem] md:rounded-[2.5rem] space-y-4">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Critical Reflection</label>
          <textarea 
            required
            rows={5}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm outline-none focus:border-indigo-500"
            placeholder="What was the most significant error in your initial logic for this build?"
          />
        </section>

        <div className="fixed bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 w-full max-w-xl px-6 z-40 space-y-4">
          {validationErrors.length > 0 && (
            <div className="bg-rose-500/90 backdrop-blur-lg border border-rose-400/30 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white text-center shadow-2xl animate-pulse">
              Security Breach: {validationErrors[0]}
            </div>
          )}
          <button 
            type="submit"
            disabled={!isReady || isSubmitting}
            className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-[2rem] font-black uppercase tracking-[0.3em] text-[10px] shadow-2xl shadow-indigo-500/40 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-30 disabled:grayscale"
          >
            {isSubmitting ? 'Transmitting Data...' : initialProject ? 'Update & Re-Deploy' : 'Finalize & Deploy'}
          </button>
        </div>
      </form>
    </div>
  );
};
