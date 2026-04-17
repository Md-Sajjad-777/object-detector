import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppWindow, Clock, Search, LogIn, LogOut, User as UserIcon } from 'lucide-react';
import { Layout } from './components/Layout';
import { Detector } from './components/Detector';
import { HistoryView } from './components/HistoryView';
import { auth, googleProvider, db, handleFirestoreError, OperationType } from './firebase';
import { signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import '@/src/i18n';

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        // Sync user to Firestore
        const userRef = doc(db, 'users', u.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: u.uid,
              displayName: u.displayName,
              email: u.email,
              photoURL: u.photoURL,
              role: 'user', // Default role
              createdAt: serverTimestamp()
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${u.uid}`);
        }
      }
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20">
           {Array.from({ length: 40 }).map((_, i) => (
              <div key={i} className="h-px bg-white/[0.03] w-full" style={{ marginTop: `${i * 2.5}%` }} />
           ))}
        </div>
        <div className="flex flex-col items-center gap-8 relative z-10">
          <div className="w-16 h-16 border-2 border-primary border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(0,242,255,0.2)]" />
          <div className="space-y-2 text-center">
            <p className="text-[10px] font-black uppercase tracking-[6px] text-primary animate-pulse">Establishing Link</p>
            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-[3px]">VisionAI Neural API v4.2.0</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[120px] animate-pulse delay-1000" />
        
        <div className="relative z-10 w-full max-w-md">
           <div className="flex flex-col items-center mb-12">
              <div className="w-16 h-16 rounded-xl bg-primary shadow-[0_0_30px_#00f2ff] flex items-center justify-center mb-6">
                 <AppWindow className="w-8 h-8 text-black" />
              </div>
              <h1 className="text-4xl font-black tracking-[-1.5px] uppercase text-primary mb-2">VisionAI</h1>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[4px]">Neural Detection Terminal</p>
           </div>

           <div className="glass p-8 rounded-2xl shadow-2xl space-y-8 relative group">
              <div className="absolute top-0 left-10 h-1 w-12 bg-primary -translate-y-px" />
              
              <div className="space-y-2 text-center focus-within:ring-primary">
                 <h2 className="text-2xl font-black uppercase tracking-tight">Access Protocol</h2>
                 <p className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Verify identity to establish secure uplink</p>
              </div>

              <div className="space-y-4">
                 <button 
                   onClick={login}
                   className="w-full py-4 bg-primary text-black rounded-xl font-black uppercase tracking-[2px] flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(0,242,255,0.2)]"
                 >
                   <LogIn className="w-5 h-5" />
                   Authorize with Google
                 </button>
                 
                 <div className="flex items-center gap-4 py-2">
                    <div className="h-px bg-white/5 flex-1" />
                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">System Status</span>
                    <div className="h-px bg-white/5 flex-1" />
                 </div>

                 <div className="grid grid-cols-2 gap-3">
                    <div className="bg-secondary/50 p-3 rounded-lg border border-border flex flex-col items-center">
                       <span className="text-[9px] font-black text-primary uppercase mb-1">Encrypted</span>
                       <span className="text-[8px] text-muted-foreground font-bold">256-BIT AES</span>
                    </div>
                    <div className="bg-secondary/50 p-3 rounded-lg border border-border flex flex-col items-center">
                       <span className="text-[9px] font-black text-success uppercase mb-1">Status</span>
                       <span className="text-[8px] text-muted-foreground font-bold">OPTIMIZED</span>
                    </div>
                 </div>
              </div>

              <p className="text-[9px] text-center text-muted-foreground uppercase font-bold tracking-[2px] pt-4">
                 Continuance implies agreement to biometric data synthesis
              </p>
           </div>
        </div>
        
        <div className="absolute inset-0 pointer-events-none opacity-20">
           {Array.from({ length: 40 }).map((_, i) => (
              <div key={i} className="h-px bg-white/[0.03] w-full" style={{ marginTop: `${i * 2.5}%` }} />
           ))}
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return <Detector />;
      case 'history':
        return <HistoryView />;
      case 'settings':
        return (
          <div className="max-w-4xl mx-auto space-y-12">
            <section className="space-y-6">
              <div className="flex items-center gap-4">
                 <div className="w-1 h-8 bg-primary shadow-[0_0_10px_#00f2ff]" />
                 <h2 className="text-2xl font-black uppercase tracking-tight">Configuration</h2>
              </div>
              <div className="bg-black/20 border border-white/5 rounded-2xl p-8 space-y-6">
                <div className="flex items-center justify-between group">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Language Protocols</p>
                    <p className="font-bold text-lg">Bilingual Interface (EN/BN)</p>
                  </div>
                  <div className="px-4 py-2 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest border border-primary/20 rounded-lg">Active</div>
                </div>
              </div>
            </section>
            
            <section className="space-y-6">
              <div className="flex items-center gap-4">
                 <div className="w-1 h-8 bg-primary shadow-[0_0_10px_#00f2ff]" />
                 <h2 className="text-2xl font-black uppercase tracking-tight">Security Token</h2>
              </div>
              <div className="bg-card glass rounded-2xl p-8 flex items-center justify-between border-white/5">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-xl bg-secondary overflow-hidden border border-white/10 shadow-lg">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt={user.displayName || ''} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <UserIcon className="w-full h-full p-4 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Verified Entity</p>
                    <p className="text-xl font-black tracking-tight uppercase">{user.displayName}</p>
                    <p className="text-xs font-bold text-primary/70 font-mono mt-1">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="px-6 py-3 bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white rounded-xl transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group"
                >
                  <LogOut className="w-4 h-4" />
                  Terminate Session
                </button>
              </div>
            </section>
          </div>
        );
      default:
        return <Detector />;
    }
  };

  return (
    <Layout currentTab={currentTab} setTab={setCurrentTab}>
      {renderContent()}
    </Layout>
  );
}
