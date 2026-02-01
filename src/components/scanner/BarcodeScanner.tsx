import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { X, Camera, SwitchCamera, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onScan,
  onClose,
  isOpen,
}) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      initScanner();
    }
    
    return () => {
      stopScanner();
    };
  }, [isOpen]);

  const initScanner = async () => {
    setIsInitializing(true);
    setError(null);

    try {
      // Demande explicite de permission caméra
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      // Arrêter le stream immédiatement, html5-qrcode va le recréer
      stream.getTracks().forEach(track => track.stop());

      const devices = await Html5Qrcode.getCameras();
      if (devices && devices.length > 0) {
        setCameras(devices);
        // Prefer back camera on mobile
        const backCameraIndex = devices.findIndex(
          (d) => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('arrière')
        );
        const preferredIndex = backCameraIndex >= 0 ? backCameraIndex : 0;
        setCurrentCameraIndex(preferredIndex);
        await startScanner(devices[preferredIndex].id);
      } else {
        setError('Aucune caméra détectée sur cet appareil');
      }
    } catch (err: any) {
      console.error('Camera error:', err);
      if (err.name === 'NotAllowedError' || err.message?.includes('Permission denied')) {
        setError('Permission caméra refusée. Veuillez autoriser l\'accès dans les paramètres de votre navigateur, puis réessayez.');
      } else if (err.name === 'NotFoundError') {
        setError('Aucune caméra trouvée sur cet appareil');
      } else if (err.name === 'NotReadableError') {
        setError('La caméra est utilisée par une autre application');
      } else {
        setError('Impossible d\'accéder à la caméra. Vérifiez vos paramètres.');
      }
    } finally {
      setIsInitializing(false);
    }
  };

  const startScanner = async (cameraId: string) => {
    try {
      // Stop existing scanner first
      await stopScanner();

      const html5QrCode = new Html5Qrcode('barcode-scanner');
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 150 },
          aspectRatio: 1.777,
        },
        (decodedText) => {
          handleScan(decodedText);
        },
        () => {
          // QR error callback - ignore, not every frame has a QR
        }
      );
    } catch (err) {
      console.error('Scanner start error:', err);
      setError('Erreur lors du démarrage du scanner');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === Html5QrcodeScannerState.SCANNING) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (err) {
        console.error('Stop scanner error:', err);
      }
      scannerRef.current = null;
    }
  };

  const handleScan = (barcode: string) => {
    // Haptic feedback on mobile
    if (navigator.vibrate) {
      navigator.vibrate(100);
    }
    
    stopScanner();
    onScan(barcode);
    onClose();
  };

  const switchCamera = async () => {
    if (cameras.length <= 1) return;
    
    const nextIndex = (currentCameraIndex + 1) % cameras.length;
    setCurrentCameraIndex(nextIndex);
    await startScanner(cameras[nextIndex].id);
  };

  const handleClose = () => {
    stopScanner();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-primary" />
          <h2 className="font-semibold">Scanner un code-barres</h2>
        </div>
        <div className="flex items-center gap-2">
          {cameras.length > 1 && (
            <Button variant="ghost" size="icon" onClick={switchCamera}>
              <SwitchCamera className="w-5 h-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Scanner area */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {isInitializing && (
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p>Initialisation de la caméra...</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <div className="p-4 rounded-full bg-destructive/10">
              <Camera className="w-8 h-8 text-destructive" />
            </div>
            <p className="text-destructive">{error}</p>
            <Button onClick={initScanner} variant="outline">
              Réessayer
            </Button>
          </div>
        )}

        <div
          id="barcode-scanner"
          className={cn(
            'w-full max-w-md rounded-lg overflow-hidden',
            (isInitializing || error) && 'hidden'
          )}
        />

        {!isInitializing && !error && (
          <p className="mt-4 text-sm text-muted-foreground text-center">
            Placez le code-barres dans le cadre
          </p>
        )}
      </div>

      {/* Instructions */}
      <div className="p-4 border-t">
        <p className="text-xs text-muted-foreground text-center">
          Supporte: EAN-13, EAN-8, UPC, Code 128, QR Code, DataMatrix
        </p>
      </div>
    </div>
  );
};
