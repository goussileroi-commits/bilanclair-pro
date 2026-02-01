import { useEffect, useState } from 'react';

/**
 * Hook pour optimiser les images avec lazy loading
 * Utilise Intersection Observer pour charger les images à la demande
 */
export function useLazyLoadImages(selector = 'img[data-lazy]') {
  const [imagesLoaded, setImagesLoaded] = useState(0);

  useEffect(() => {
    const images = document.querySelectorAll(selector);
    
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          const src = img.getAttribute('data-lazy');
          
          if (src) {
            img.src = src;
            img.removeAttribute('data-lazy');
            imageObserver.unobserve(img);
            setImagesLoaded(prev => prev + 1);
          }
        }
      });
    }, {
      rootMargin: '50px', // Charger 50px avant d'entrer en vue
    });

    images.forEach(img => imageObserver.observe(img));

    return () => {
      images.forEach(img => imageObserver.unobserve(img));
    };
  }, [selector]);

  return imagesLoaded;
}

/**
 * Hook pour mesurer la performance
 */
export function usePerformanceMetrics() {
  useEffect(() => {
    if ('performance' in window && 'PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry) => {
            console.log(`${entry.name}: ${(entry as any).duration}ms`);
          });
        });

        observer.observe({ entryTypes: ['navigation', 'resource', 'paint'] });

        return () => observer.disconnect();
      } catch (e) {
        console.error('Performance monitoring not supported', e);
      }
    }
  }, []);
}

/**
 * Utility pour précharger les ressources critiques
 */
export function preloadResource(href: string, as: string) {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.href = href;
  link.as = as;
  document.head.appendChild(link);
}

/**
 * Utility pour les hint DNS-prefetch
 */
export function dnsPrefetch(hostname: string) {
  const link = document.createElement('link');
  link.rel = 'dns-prefetch';
  link.href = `//${hostname}`;
  document.head.appendChild(link);
}
