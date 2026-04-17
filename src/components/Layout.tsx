import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, History, Settings, Languages, Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface SidebarItemProps {
  icon: typeof LayoutDashboard;
  label: string;
  active?: boolean;
  onClick?: () => void;
}

const SidebarItem = ({ icon: Icon, label, active, onClick }: SidebarItemProps) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 px-4 py-3 w-full rounded-lg transition-all duration-200 border-l-3",
      active 
        ? "bg-primary/10 text-primary font-bold border-primary shadow-[inset_0_0_10px_rgba(0,242,255,0.1)]" 
        : "text-muted-foreground hover:bg-white/5 hover:text-foreground border-transparent"
    )}
  >
    <Icon className="w-5 h-5" />
    <span className="text-[13px] tracking-wide uppercase font-semibold">{label}</span>
  </button>
);

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
}

export const Sidebar = ({ currentTab, setTab }: SidebarProps) => {
  const { t, i18n } = useTranslation();

  return (
    <aside className="w-60 bg-background flex flex-col h-screen sticky top-0 border-r border-border/50">
      <div className="p-4 flex flex-col h-full">
        <div className="flex items-center gap-3 px-2 mb-10 mt-2">
          <div className="w-5 h-5 rounded-[4px] bg-primary shadow-[0_0_15px_#00f2ff] flex items-center justify-center p-1">
             <div className="w-full h-full bg-black rounded-[2px]" />
          </div>
          <span className="font-black text-xl tracking-[1.5px] text-primary uppercase leading-none">VisionAI</span>
        </div>

        <nav className="space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label={t('common.dashboard')} 
            active={currentTab === 'dashboard'}
            onClick={() => setTab('dashboard')}
          />
          <SidebarItem 
            icon={History} 
            label={t('common.history')} 
            active={currentTab === 'history'}
            onClick={() => setTab('history')}
          />
          <SidebarItem 
            icon={Settings} 
            label={t('common.settings')} 
            active={currentTab === 'settings'}
            onClick={() => setTab('settings')}
          />
        </nav>

        <div className="mt-auto pt-4 space-y-4">
          <div className="bg-secondary p-[2px] rounded-full flex border border-border">
             <button 
               onClick={() => i18n.changeLanguage('en')}
               className={cn("flex-1 py-2 text-[10px] uppercase font-bold rounded-full transition-all", i18n.language === 'en' ? "bg-primary text-black" : "text-muted-foreground")}
             >EN</button>
             <button 
               onClick={() => i18n.changeLanguage('bn')}
               className={cn("flex-1 py-2 text-[10px] uppercase font-bold rounded-full transition-all", i18n.language === 'bn' ? "bg-primary text-black" : "text-muted-foreground")}
             >BN</button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export const Layout = ({ children, currentTab, setTab }: { children: ReactNode, currentTab: string, setTab: (tab: string) => void }) => {
  return (
    <div className="flex h-screen bg-background text-foreground font-sans selection:bg-primary/30">
      <Sidebar currentTab={currentTab} setTab={setTab} />
      <main className="flex-1 flex flex-col overflow-hidden bg-white/[0.02]">
        <header className="h-[60px] border-b border-border/50 flex items-center px-8 bg-black/40 backdrop-blur-md sticky top-0 z-10 justify-between">
          <div className="flex items-center gap-4">
             <h1 className="text-xs font-black uppercase tracking-[2px] text-muted-foreground">/ system / {currentTab}</h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="w-8 h-8 rounded-full bg-secondary border border-border" />
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-8 pb-16">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
            >
              {children}
            </motion.div>
          </div>
        </div>

        <footer className="h-10 border-t border-border/50 bg-[#0d1117] flex items-center px-6 justify-between text-[10px] uppercase font-semibold text-muted-foreground tracking-widest">
           <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-success shadow-[0_0_6px_#2ea043]" />
              NEURAL ENGINE: ACTIVE (VISION-XL)
           </div>
           <div className="flex items-center gap-6">
              <span>LATENCY: 14MS</span>
              <span>RES: 1080P @ 60FPS</span>
              <span className="text-primary/50">SSL ENCRYPTED</span>
           </div>
        </footer>
      </main>
    </div>
  );
};
