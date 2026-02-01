import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, X, Image as ImageIcon, Loader2, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface ProductPhotoCaptureProps {
  value: string | null;
  onChange: (url: string | null) => void;
  disabled?: boolean;
  organizationId?: string | null;
}

export const ProductPhotoCapture: React.FC<ProductPhotoCaptureProps> = ({
  value,
  onChange,
  disabled = false,
  organizationId,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      setIsCapturing(true);
      
      // Attendre que le composant soit monté
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play();
        }
      }, 100);
    } catch (error: any) {
      console.error('Camera error:', error);
      if (error.name === 'NotAllowedError') {
        toast.error('Permission caméra refusée. Veuillez autoriser l\'accès.');
      } else {
        toast.error('Impossible d\'accéder à la caméra');
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCapturing(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.drawImage(videoRef.current, 0, 0);
    
    // Convertir en blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      
      stopCamera();
      await uploadPhoto(blob);
    }, 'image/jpeg', 0.8);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Vérifier le type de fichier
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }

    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('L\'image ne doit pas dépasser 5 Mo');
      return;
    }

    await uploadPhoto(file);
  };

  const uploadPhoto = async (file: Blob | File) => {
    setIsUploading(true);
    
    try {
      const fileName = `product-${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
      
      // Use organization-scoped folder structure for security
      // Format: {organizationId}/{filename} - required by RLS policies
      const filePath = organizationId 
        ? `${organizationId}/${fileName}`
        : `products/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (uploadError) {
        // Si le bucket n'existe pas, on utilise une URL data
        console.warn('Storage upload failed, using data URL:', uploadError);
        
        // Convertir en data URL comme fallback
        const reader = new FileReader();
        reader.onloadend = () => {
          onChange(reader.result as string);
          toast.success('Photo ajoutée');
        };
        reader.readAsDataURL(file instanceof Blob ? file : file);
        return;
      }

      // Obtenir l'URL publique
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath);

      onChange(publicUrl);
      toast.success('Photo téléchargée avec succès');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Erreur lors du téléchargement');
    } finally {
      setIsUploading(false);
    }
  };

  const removePhoto = () => {
    onChange(null);
  };

  if (isCapturing) {
    return (
      <div className="space-y-3">
        <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex gap-2">
          <Button 
            type="button" 
            variant="outline" 
            className="flex-1"
            onClick={stopCamera}
          >
            <X className="w-4 h-4 mr-2" />
            Annuler
          </Button>
          <Button 
            type="button" 
            className="flex-1"
            onClick={capturePhoto}
          >
            <Camera className="w-4 h-4 mr-2" />
            Capturer
          </Button>
        </div>
      </div>
    );
  }

  if (value) {
    return (
      <div className="space-y-3">
        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
          <img 
            src={value} 
            alt="Photo du produit" 
            className="w-full h-full object-contain"
          />
          {!disabled && (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2"
              onClick={removePhoto}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
        {!disabled && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              removePhoto();
            }}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Changer la photo
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div 
        className={cn(
          "aspect-video bg-muted rounded-lg border-2 border-dashed border-muted-foreground/25",
          "flex flex-col items-center justify-center gap-3",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        {isUploading ? (
          <>
            <Loader2 className="w-8 h-8 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground">Téléchargement...</p>
          </>
        ) : (
          <>
            <ImageIcon className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground text-center px-4">
              Ajoutez une photo du produit
            </p>
          </>
        )}
      </div>
      
      {!disabled && !isUploading && (
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={startCamera}
          >
            <Camera className="w-4 h-4 mr-2" />
            Caméra
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon className="w-4 h-4 mr-2" />
            Galerie
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileSelect}
          />
        </div>
      )}
    </div>
  );
};
