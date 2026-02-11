
import React, { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import { Dashboard } from './pages/Dashboard';
import { ProjectSubmission } from './pages/ProjectSubmission';
import { ReviewProjects } from './pages/ReviewProjects';
import { Community } from './pages/Community';
import { FacultyAdmin } from './pages/FacultyAdmin';
import { PeerReviewPortal } from './pages/PeerReviewPortal';
import { ProjectLibrary } from './pages/ProjectLibrary';
import { ProfileSettings } from './pages/ProfileSettings';
import { NoteTerminal } from './pages/NoteTerminal';
import { LearningJournal } from './pages/LearningJournal';
import { WeeklySynthesis } from './pages/WeeklySynthesis';
import { IdeaDump } from './pages/IdeaDump';
import { AuthGateway } from './components/AuthGateway';
import { Profile, ProjectSubmission as IProjectSubmission } from './types';

type Screen = 'dashboard' | 'submit' | 'faculty' | 'community' | 'admin' | 'peer-review' | 'library' | 'profile' | 'notes' | 'journal' | 'weekly' | 'ideadump';

const ADMIN_EMAILS = ['harish@stratai.io'];

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<IProjectSubmission | null>(null);

  useEffect(() => {
    const initApp = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        setSession(initialSession);

        if (initialSession) {
          setUserEmail(initialSession.user.email || null);
          await fetchOrCreateProfile(initialSession.user.id);
        }
      } catch (err) {
        console.error("App init failure:", err);
      } finally {
        setLoading(false);
      }
    };

    initApp();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session) {
        setUserEmail(session.user.email || null);
        await fetchOrCreateProfile(session.user.id);
      } else {
        setProfile(null);
        setUserEmail(null);
      }
    });

    const handleNavigate = (e: any) => {
      if (e.detail) {
        if (typeof e.detail === 'string') {
          navigateTo(e.detail as Screen);
        } else if (e.detail.screen) {
          if (e.detail.data) setEditingProject(e.detail.data);
          navigateTo(e.detail.screen as Screen);
        }
      }
    };
    window.addEventListener('navigate', handleNavigate);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('navigate', handleNavigate);
    };
  }, []);

  const fetchOrCreateProfile = async (userId: string) => {
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      
      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      const email = user?.email || '';
      const isSystemAdmin = ADMIN_EMAILS.includes(email);

      if (!data) {
        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            full_name: user?.user_metadata?.full_name || 'Authorized Architect',
            role: isSystemAdmin ? 'admin' : 'student',
            current_stage: 1,
            power_data: { total: 0, completion: 0, performance: 0, consistency: 0 }
          })
          .select()
          .single();
        
        if (insertError) throw insertError;
        setProfile(newProfile);
      } else {
        if (isSystemAdmin && data.role === 'student') {
          const { data: updatedProfile } = await supabase
            .from('profiles')
            .update({ role: 'admin' })
            .eq('id', userId)
            .select()
            .single();
          if (updatedProfile) setProfile(updatedProfile);
          else setProfile(data);
        } else {
          setProfile(data);
        }
      }
    } catch (err) {
      console.error("Profile sync error:", err);
    } finally {
      setProfileLoading(false);
    }
  };

  const navigateTo = (screen: Screen) => {
    if (screen !== 'submit') setEditingProject(null);
    setCurrentScreen(screen);
    setMobileMenuOpen(false);
  };

  if (loading || (session && profileLoading)) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#020617] gap-6">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-indigo-500/20 rounded-full"></div>
        <div className="absolute top-0 left-0 w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
      <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em] animate-pulse">Syncing Mission Directives...</p>
    </div>
  );

  if (!session) return <AuthGateway />;

  const isAdmin = (profile?.role === 'admin' || profile?.role === 'faculty') || (userEmail && ADMIN_EMAILS.includes(userEmail));

  const renderScreen = () => {
    switch(currentScreen) {
      case 'dashboard': 
        return isAdmin ? <FacultyAdmin /> : <Dashboard />;
      case 'submit': 
        return !isAdmin ? <ProjectSubmission initialProject={editingProject} onCancel={() => navigateTo('library')} /> : <FacultyAdmin />;
      case 'faculty': 
        return isAdmin ? <ReviewProjects /> : <Dashboard />;
      case 'community': 
        return <Community />;
      case 'admin': 
        return isAdmin ? <FacultyAdmin /> : <Dashboard />;
      case 'peer-review': 
        return !isAdmin ? <PeerReviewPortal /> : <FacultyAdmin />;
      case 'library': 
        return <ProjectLibrary />;
      case 'profile': 
        return <ProfileSettings />;
      case 'notes': 
        return !isAdmin ? <NoteTerminal /> : <FacultyAdmin />;
      case 'journal': 
        return <LearningJournal />;
      case 'weekly': 
        return <WeeklySynthesis />;
      case 'ideadump':
        return <IdeaDump />;
      default: 
        return isAdmin ? <FacultyAdmin /> : <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden font-sans bg-[#020617] text-white">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden transition-opacity" 
          onClick={() => setMobileMenuOpen(false)} 
        />
      )}

      {/* Navigation Sidebar */}
      <nav className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-[#020617]/95 backdrop-blur-3xl border-r border-white/5 
        transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full p-8">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-purple-500 rounded-xl flex items-center justify-center shadow-lg border border-white/10">
                 <span className="text-white font-black text-xl italic">N8</span>
              </div>
              <div>
                 <h2 className="text-white font-black text-xs uppercase tracking-widest leading-none">MASTERY</h2>
                 <p className="text-indigo-400 text-[8px] font-black uppercase tracking-[0.2em] mt-0.5">Terminal Live v1.0</p>
              </div>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-2 text-slate-500 hover:text-white transition-colors border border-white/10 rounded-lg">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar pr-2">
            {!isAdmin ? (
              <>
                <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4 ml-2">Mission Protocol</div>
                <NavItem active={currentScreen === 'dashboard'} onClick={() => navigateTo('dashboard')} label="Overview" icon="📊" />
                <NavItem active={currentScreen === 'ideadump'} onClick={() => navigateTo('ideadump')} label="Idea Dump" icon="💡" />
                <NavItem active={currentScreen === 'submit'} onClick={() => navigateTo('submit')} label="Deploy Build" icon="🚀" />
                <NavItem active={currentScreen === 'journal'} onClick={() => navigateTo('journal')} label="Neural Sync" icon="⚡" />
                <NavItem active={currentScreen === 'weekly'} onClick={() => navigateTo('weekly')} label="Weekly Synthesis" icon="📅" />
                <NavItem active={currentScreen === 'notes'} onClick={() => navigateTo('notes')} label="Memory Bank" icon="🧠" />
                <NavItem active={currentScreen === 'peer-review'} onClick={() => navigateTo('peer-review')} label="Peer Portal" icon="🤝" />
              </>
            ) : (
              <>
                <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4 ml-2">Command Authority</div>
                <NavItem active={currentScreen === 'admin' || currentScreen === 'dashboard'} onClick={() => navigateTo('admin')} label="Admin Center" icon="⚙️" />
                <NavItem active={currentScreen === 'ideadump'} onClick={() => navigateTo('ideadump')} label="Idea Dump" icon="💡" />
                <NavItem active={currentScreen === 'faculty'} onClick={() => navigateTo('faculty')} label="Verification" icon="⚖️" />
              </>
            )}

            <div className="pt-8 space-y-2">
              <div className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-4 ml-2">Node Network</div>
              <NavItem active={currentScreen === 'library'} onClick={() => navigateTo('library')} label="Architect Vault" icon="🏛️" />
              <NavItem active={currentScreen === 'community'} onClick={() => navigateTo('community')} label="Network Hub" icon="📡" />
            </div>
          </div>

          <div className="mt-auto space-y-4 pt-6 border-t border-white/5">
            <button 
              onClick={() => navigateTo('profile')}
              className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all ${currentScreen === 'profile' ? 'bg-indigo-500/10 border border-indigo-500/20' : 'hover:bg-white/5'}`}
            >
              <img src={profile?.avatar_url || `https://i.pravatar.cc/150?u=${session?.user?.id}`} className="w-10 h-10 rounded-xl border border-white/10 shadow-sm object-cover" alt="" />
              <div className="flex-1 overflow-hidden text-left">
                <div className="text-xs font-black text-white truncate">{profile?.full_name || 'Architect'}</div>
                <div className="text-[8px] text-indigo-400 font-black uppercase tracking-widest mt-0.5">{isAdmin ? 'Faculty Command' : 'Authorized Agent'}</div>
              </div>
            </button>
            <button onClick={() => supabase.auth.signOut()} className="w-full py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Terminate Link</button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#020617] relative">
        {/* Mobile Header Trigger */}
        <header className="lg:hidden flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#020617]/50 backdrop-blur-xl z-30">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 bg-gradient-to-tr from-indigo-600 to-purple-500 rounded-lg flex items-center justify-center border border-white/10">
               <span className="text-white font-black text-sm italic">N8</span>
             </div>
             <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Mastery</span>
          </div>
          <button 
            onClick={() => setMobileMenuOpen(true)}
            className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl hover:bg-indigo-500 hover:text-white transition-all shadow-[0_0_15px_rgba(99,102,241,0.15)]"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto relative custom-scrollbar">
          <div className="max-w-[1400px] mx-auto min-h-full">
            {renderScreen()}
          </div>
        </main>
      </div>
    </div>
  );
};

const NavItem = ({ active, label, icon, onClick }: { active: boolean; label: string; icon: string; onClick: () => void }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all ${active ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(99,102,241,0.4)]' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}>
    <span className="text-xl">{icon}</span>
    <span className="font-black text-[10px] uppercase tracking-widest">{label}</span>
  </button>
);

export default App;
