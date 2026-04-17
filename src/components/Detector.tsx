import { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, CameraOff, Loader2, Info, Maximize2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { detectObjects, DetectionResult } from '@/src/lib/detection';
import { fetchObjectDetails, ObjectDetails } from '@/src/services/geminiService';
import { cn } from '@/src/lib/utils';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export const Detector = () => {
  const { t, i18n } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [detections, setDetections] = useState<DetectionResult[]>([]);
  const [selectedObject, setSelectedObject] = useState<ObjectDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);
  
  // Track recently saved classes to avoid flooding firestore
  const lastSavedRef = useRef<Record<string, number>>({});

  // Initialize detector
  useEffect(() => {
    import('@/src/lib/detection').then(m => {
      m.loadModel().then(() => setIsModelLoading(false));
    });
  }, []);

  const startVideo = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
      }
    } catch (err) {
      console.error("Error accessing webcam:", err);
    }
  };

  const stopVideo = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      setIsStreaming(false);
      setDetections([]);
    }
  };

  const saveToHistory = async (detection: DetectionResult, details?: ObjectDetails) => {
    if (!auth.currentUser) return;
    
    // Check if we saved this class in the last 10 seconds
    const now = Date.now();
    if (lastSavedRef.current[detection.class] && now - lastSavedRef.current[detection.class] < 10000) {
      return;
    }

    try {
      await addDoc(collection(db, 'detections'), {
        uid: auth.currentUser.uid,
        objectClass: detection.class,
        confidence: detection.score,
        timestamp: serverTimestamp(),
        details: details ? {
          category: details.category,
          lifespan: details.lifespan,
          length: details.length,
          width: details.width
        } : null
      });
      lastSavedRef.current[detection.class] = now;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'detections');
    }
  };

  const processDetection = async () => {
    if (!videoRef.current || !isStreaming) return;

    // Check if video is truly ready (readyState 4 = HAVE_ENOUGH_DATA)
    if (videoRef.current.readyState === 4 && videoRef.current.videoWidth > 0) {
      try {
        const results = await detectObjects(videoRef.current);
        setDetections(results);
        
        results.forEach(det => {
          if (det.score > 0.85) {
            saveToHistory(det);
          }
        });
        
        if (canvasRef.current && videoRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            results.forEach(det => {
              const [x,y,w,h] = det.bbox;
              ctx.strokeStyle = '#00f2ff';
              ctx.lineWidth = 2;
              ctx.strokeRect(x,y,w,h);
              
              ctx.fillStyle = 'rgba(0, 242, 255, 0.1)';
              ctx.fillRect(x,y,w,h);
              
              ctx.fillStyle = '#00f2ff';
              ctx.font = 'bold 10px Inter';
              const label = `${det.class} [${Math.round(det.score * 100)}%]`.toUpperCase();
              const textWidth = ctx.measureText(label).width;
              ctx.fillRect(x, y > 20 ? y - 20 : y, textWidth + 12, 20);
              ctx.fillStyle = '#000000';
              ctx.fillText(label, x + 6, y > 20 ? y - 6 : y + 14);
            });
          }
        }
      } catch (err) {
        console.error("Detection error:", err);
      }
    }

    if (isStreaming) {
      requestAnimationFrame(processDetection);
    }
  };

  useEffect(() => {
    if (isStreaming) {
      processDetection();
    }
  }, [isStreaming]);

  const handleObjectClick = async (className: string, score: number) => {
    setIsLoadingDetails(true);
    try {
      const details = await fetchObjectDetails(className);
      setSelectedObject(details);
      saveToHistory({ class: className, score, bbox: [0,0,0,0] }, details);
    } catch (err) {
      console.error("Error fetching object details:", err);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-1 bg-[#222122]/10 min-h-full">
      <div className="lg:col-span-8 space-y-6 lg:p-4">
        <div className="relative aspect-video bg-black rounded-xl overflow-hidden shadow-2xl group border border-white/5">
          {isModelLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 text-white gap-4">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
              <p className="text-xs font-black uppercase tracking-[4px]">Initializing Neural API...</p>
            </div>
          )}
          
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover opacity-80"
            onLoadedMetadata={() => {
              if (canvasRef.current && videoRef.current) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
              }
            }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 pointer-events-none w-full h-full z-10"
          />
          
          {isStreaming && <div className="scanline" />}
          
          {!isStreaming && !isModelLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[4px]">
              <button
                onClick={startVideo}
                className="bg-primary text-black px-10 py-4 rounded-lg font-black uppercase tracking-[2px] flex items-center gap-3 hover:scale-105 transition-all shadow-[0_0_20px_rgba(0,242,255,0.4)]"
              >
                <Camera className="w-5 h-5" />
                Initiate Link
              </button>
            </div>
          )}

          {isStreaming && (
            <div className="absolute top-4 right-4 flex gap-2 z-20">
               <button
                  onClick={stopVideo}
                  className="bg-destructive/20 text-destructive p-3 rounded-lg border border-destructive/30 hover:bg-destructive hover:text-white transition-all backdrop-blur-md"
                >
                  <CameraOff className="w-5 h-5" />
                </button>
            </div>
          )}
        </div>

        <div className="bg-transparent rounded-xl p-4 border border-white/5">
          <h3 className="text-[10px] font-black uppercase tracking-[2px] text-muted-foreground mb-4 flex items-center gap-2">
            Captured Feed Stream
          </h3>
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {detections.length > 0 ? (
                detections.map((det, i) => (
                  <motion.button
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    key={`${det.class}-${i}`}
                    onClick={() => handleObjectClick(det.class, det.score)}
                    className="flex items-center gap-3 px-4 py-2 bg-secondary border border-border rounded-lg text-xs font-bold uppercase tracking-wide hover:border-primary/50 transition-all group"
                  >
                    <span className="text-foreground">{det.class}</span>
                    <span className="text-primary font-mono opacity-80">{(det.score * 100).toFixed(1)}%</span>
                  </motion.button>
                ))
              ) : (
                <p className="text-[11px] text-muted-foreground font-semibold uppercase tracking-widest py-2 px-1">Waiting for signal...</p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 bg-[#05070a]/50 border-l border-white/5 min-h-full">
        <div className="p-6 space-y-8 sticky top-0 h-full flex flex-col">
          <h3 className="text-[11px] font-black uppercase tracking-[3px] text-muted-foreground flex items-center gap-2">
            Analysis Terminal
          </h3>

          <AnimatePresence mode="wait">
            {isLoadingDetails ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center gap-4"
              >
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-[10px] uppercase font-bold tracking-[2px] text-muted-foreground text-center">Decrypting Object Signature...</p>
              </motion.div>
            ) : selectedObject ? (
              <motion.div
                key="details"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="flex-1 space-y-8"
              >
                <div className="space-y-4">
                  <span className="px-2 py-1 bg-primary/20 text-primary text-[9px] font-black uppercase tracking-widest border border-primary/30 rounded">
                    {selectedObject.category}
                  </span>
                  <h4 className="text-5xl font-black uppercase tracking-[-2px] leading-tight">{selectedObject.className}</h4>
                </div>

                <div className="grid grid-cols-2 gap-px bg-white/5 border border-white/5 rounded-xl overflow-hidden">
                  <div className="bg-background p-4 border-r border-b border-white/5">
                    <p className="text-[9px] text-muted-foreground uppercase font-black mb-2 tracking-widest">Lifespan</p>
                    <p className="font-bold text-sm tracking-wide text-primary">{selectedObject.lifespan}</p>
                  </div>
                  <div className="bg-background p-4 border-b border-white/5">
                    <p className="text-[9px] text-muted-foreground uppercase font-black mb-2 tracking-widest">Metrics</p>
                    <p className="font-bold text-sm tracking-wide text-primary">{selectedObject.length} × {selectedObject.width}</p>
                  </div>
                  <div className="bg-background p-4 col-span-2">
                    <p className="text-[9px] text-muted-foreground uppercase font-black mb-2 tracking-widest">Status</p>
                    <p className="font-bold text-xs tracking-widest text-[#2ea043] flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_8px_#2ea043]" />
                      SYNCHRONIZED
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                   <div className="bg-[#161b22]/40 p-5 rounded-xl border border-white/5 relative group">
                      <div className="absolute top-0 left-4 h-1 w-8 bg-primary -translate-y-px" />
                      <p className="text-[10px] font-black text-muted-foreground uppercase mb-3 tracking-widest">Digital Lexicon (EN)</p>
                      <p className="text-foreground/90 text-sm leading-relaxed font-medium">{selectedObject.descriptionEn}</p>
                   </div>
                   <div className="bg-[#161b22]/40 p-5 rounded-xl border border-white/5 relative group">
                      <div className="absolute top-0 left-4 h-1 w-8 bg-accent -translate-y-px" />
                      <p className="text-[10px] font-black text-muted-foreground uppercase mb-3 tracking-widest">শব্দভাণ্ডার (BN)</p>
                      <p className="text-foreground/90 text-sm leading-relaxed font-medium font-bn">{selectedObject.descriptionBn}</p>
                   </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center text-center space-y-6 opacity-40"
              >
                <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-white/20 flex items-center justify-center rotate-45">
                   <Maximize2 className="w-8 h-8 text-muted-foreground -rotate-45" />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-black uppercase tracking-[3px]">Waiting for target</p>
                  <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-widest max-w-[180px] mx-auto leading-relaxed">
                    Select a detected visual signature to begin terminal analysis
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <button className="w-full py-4 bg-primary text-black text-[12px] font-black uppercase tracking-[3px] rounded-lg hover:shadow-[0_0_30px_rgba(0,242,255,0.3)] transition-all">
             Generate Snapshot
          </button>
        </div>
      </div>
    </div>
  );
};
