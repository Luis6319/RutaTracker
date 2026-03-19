import { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, X, RotateCcw, Check } from 'lucide-react';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageFile: File) => void;
  title?: string;
}

export default function CameraCapture({ isOpen, onClose, onCapture, title = "Tomar Foto" }: CameraCaptureProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: { ideal: 'environment' }, // Prefer back camera but allow front if not available
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 }
        },
        audio: false
      });
      
      setStream(mediaStream);
      setIsStreaming(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError('Permisos de cámara denegados. Por favor, permite el acceso a la cámara.');
        } else if (err.name === 'NotFoundError') {
          setError('No se encontró cámara en el dispositivo.');
        } else if (err.name === 'NotSupportedError') {
          setError('La cámara no es compatible con este navegador.');
        } else {
          setError('Error al acceder a la cámara. Verifica los permisos.');
        }
      } else {
        setError('Error desconocido al acceder a la cámara.');
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsStreaming(false);
    }
  }, [stream]);

  const handleClose = useCallback(() => {
    stopCamera();
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
      setCapturedImage(null);
    }
    setError(null);
    onClose();
  }, [stopCamera, capturedImage, onClose]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw the video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to blob and create URL
    canvas.toBlob((blob) => {
      if (blob) {
        const imageUrl = URL.createObjectURL(blob);
        setCapturedImage(imageUrl);
        stopCamera();
      }
    }, 'image/jpeg', 0.8);
  }, [stopCamera]);

  const confirmCapture = useCallback(() => {
    if (!canvasRef.current || !capturedImage) return;

    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const file = new File([blob], `foto-${timestamp}.jpg`, { type: 'image/jpeg' });
        onCapture(file);
        handleClose();
      }
    }, 'image/jpeg', 0.9); // Higher quality
  }, [capturedImage, onCapture, handleClose]);

  const retakePhoto = useCallback(() => {
    if (capturedImage) {
      URL.revokeObjectURL(capturedImage);
      setCapturedImage(null);
    }
    startCamera();
  }, [capturedImage, startCamera]);

  // Start camera when modal opens
  useEffect(() => {
    if (isOpen && !isStreaming && !capturedImage) {
      startCamera();
    }
    
    // Cleanup when modal closes
    return () => {
      if (stream && !isOpen) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isOpen, isStreaming, capturedImage, startCamera, stream]);

  if (!isOpen) return null;

  return (
    <div className="w-full h-full bg-black flex flex-col overflow-hidden relative">
      {/* Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-gradient-to-b from-black/80 to-transparent text-white p-6 pt-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Camera size={16} />
             </div>
             <h2 className="text-[14px] font-black uppercase tracking-[2px]">{title}</h2>
          </div>
          <button
            onClick={handleClose}
            className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center transition-all active:scale-90"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Main Content: Flexible video area */}
      <div className="flex-1 relative bg-slate-900 overflow-hidden min-h-0">
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white p-8">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 mb-6 border border-red-500/20">
                <Camera className="w-10 h-10" />
            </div>
            <p className="text-[14px] font-bold mb-6 text-slate-300 max-w-[240px] leading-relaxed">{error}</p>
            <button
              onClick={startCamera}
              className="px-8 bg-white text-black h-14 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl"
            >
              Reintentar
            </button>
          </div>
        ) : capturedImage ? (
          <img
            src={capturedImage}
            alt="Preview"
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* FIXED Shutter Bar (Always at bottom) */}
      <div className="h-[140px] bg-slate-950 flex flex-col items-center justify-center relative border-t border-white/5 pb-6">
        {capturedImage ? (
          <div className="flex items-center gap-6 px-10 w-full animate-in fade-in slide-in-from-bottom-4">
            <button
              onClick={retakePhoto}
              className="w-16 h-16 bg-white/5 border border-white/10 text-white rounded-full flex items-center justify-center active:scale-95 transition-all"
              title="Borrar y repetir"
            >
              <RotateCcw className="w-7 h-7" />
            </button>
            
            <button
              onClick={confirmCapture}
              className="flex-1 h-16 bg-blue-600 text-white rounded-[28px] flex items-center justify-center gap-3 font-black uppercase tracking-widest text-[13px] shadow-2xl shadow-blue-500/40 active:scale-[0.98]"
            >
              <Check className="w-6 h-6" />
              USAR FOTO
            </button>
          </div>
        ) : (
          <>
            <button
              onClick={capturePhoto}
              disabled={!isStreaming}
              className="w-24 h-24 bg-white rounded-full flex items-center justify-center p-2 shadow-[0_0_50px_rgba(255,255,255,0.2)] active:scale-90 transition-all disabled:opacity-20"
            >
              <div className="w-full h-full rounded-full border-[4px] border-slate-900 flex items-center justify-center group">
                  <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center group-hover:bg-slate-800 transition-colors">
                      <Camera className="w-8 h-8 text-white" />
                  </div>
              </div>
            </button>

            {!isStreaming && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
                 <div className="flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <p className="text-white text-[10px] font-black uppercase tracking-[4px]">Iniciando</p>
                 </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
