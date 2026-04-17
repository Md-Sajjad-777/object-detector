import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Search, Trash2, Calendar, LayoutGrid, List, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc, Timestamp } from 'firebase/firestore';

interface DetectionHistoryItem {
  id: string;
  uid: string;
  objectClass: string;
  confidence: number;
  timestamp: Timestamp;
  details?: {
    category: string;
    lifespan: string;
    length: string;
    width: string;
  };
}

export const HistoryView = () => {
  const { t } = useTranslation();
  const [history, setHistory] = useState<DetectionHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'detections'),
      where('uid', '==', auth.currentUser.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: DetectionHistoryItem[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as DetectionHistoryItem);
      });
      setHistory(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'detections');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const deleteHistoryItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'detections', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `detections/${id}`);
    }
  };

  const filteredHistory = history.filter(item => 
    item.objectClass.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 min-h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/5 pb-8">
        <div className="space-y-1">
          <h2 className="text-3xl font-black uppercase tracking-[-1px] text-foreground">Archive Log</h2>
          <p className="text-[10px] uppercase font-bold tracking-[3px] text-muted-foreground">System Metadata Retrieval Entry</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <input
              type="text"
              placeholder="FILTER BY SIGNATURE..."
              className="pl-12 pr-6 py-3 bg-secondary/50 border border-border rounded-lg text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:ring-1 focus:ring-primary/50 w-full md:w-64 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex border border-border rounded-lg overflow-hidden bg-secondary/30 shadow-[0_0_10px_rgba(0,0,0,0.3)]">
            <button
              onClick={() => setViewMode('grid')}
              className={cn("p-3 transition-colors", viewMode === 'grid' ? "bg-primary text-black" : "text-muted-foreground hover:text-foreground")}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn("p-3 transition-colors", viewMode === 'list' ? "bg-primary text-black" : "text-muted-foreground hover:text-foreground")}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
           <Loader2 className="w-10 h-10 animate-spin text-primary" />
           <p className="text-[10px] font-bold uppercase tracking-[4px] text-muted-foreground">Accessing Records...</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center space-y-4 opacity-50">
           <Clock className="w-12 h-12 text-muted-foreground" />
           <p className="text-[12px] font-bold uppercase tracking-[2px]">No data in current index</p>
        </div>
      ) : (
        <div className={cn(
          viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
            : "space-y-4"
        )}>
          <AnimatePresence mode="popLayout">
            {filteredHistory.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "group relative bg-[#161b22]/40 border border-white/5 rounded-xl hover:border-primary/50 transition-all overflow-hidden",
                  viewMode === 'list' ? "flex items-center p-4 gap-6" : "p-6"
                )}
              >
                <div className="absolute top-0 left-0 h-1 w-8 bg-primary/30 group-hover:bg-primary transition-colors" />
                
                <div className={cn(
                  "flex justify-between items-start mb-4",
                  viewMode === 'list' ? "mb-0 min-w-[200px]" : ""
                )}>
                  <div>
                    <h4 className="text-xl font-black uppercase tracking-[-0.5px] group-hover:text-primary transition-colors">{item.objectClass}</h4>
                    <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground bg-white/5 px-2 py-1 rounded inline-block mt-1">
                      {item.details?.category || 'Unidentified'}
                    </span>
                  </div>
                  <span className="text-primary font-mono text-[10px] font-bold leading-none py-1.5 px-2 border border-primary/20 rounded bg-primary/5">
                     {(item.confidence * 100).toFixed(1)}%
                  </span>
                </div>

                {viewMode === 'grid' && (
                  <div className="space-y-4 mb-6">
                    <p className="text-[10px] text-foreground/70 line-clamp-2 leading-relaxed uppercase tracking-wider font-bold">
                       Visual Signature Record Captured from Real-time Stream
                    </p>
                    {item.details && (
                      <div className="grid grid-cols-2 gap-px bg-white/5 border border-white/5 rounded overflow-hidden">
                        <div className="bg-background/40 p-2 text-[9px]">
                           <span className="text-muted-foreground block font-black mb-0.5">METRICS</span>
                           <span className="text-primary font-bold">{item.details.length}x{item.details.width}</span>
                        </div>
                        <div className="bg-background/40 p-2 text-[9px]">
                           <span className="text-muted-foreground block font-black mb-0.5">LIFE</span>
                           <span className="text-primary font-bold">{item.details.lifespan}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className={cn(
                  "flex items-center justify-between pt-4 border-t border-white/5",
                  viewMode === 'list' ? "flex-1 border-t-0 pt-0 ml-auto" : ""
                )}>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span className="text-[9px] font-black uppercase tracking-widest">
                      {item.timestamp?.toDate().toLocaleString() || 'Syncing...'}
                    </span>
                  </div>
                  
                  <button
                    onClick={() => deleteHistoryItem(item.id)}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

import { cn } from '../lib/utils';
