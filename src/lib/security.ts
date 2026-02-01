/**
 * Validation & Security utilities pour BilanClair Pro
 */

// Rate limiting - Prévenir les abus
class RateLimiter {
  private attempts: Map<string, number[]> = new Map();
  private maxAttempts: number;
  private windowMs: number;

  constructor(maxAttempts = 5, windowMs = 60000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const attempts = this.attempts.get(key) || [];
    
    // Nettoyer les anciennes tentatives
    const recentAttempts = attempts.filter(time => now - time < this.windowMs);
    
    if (recentAttempts.length >= this.maxAttempts) {
      return false;
    }

    recentAttempts.push(now);
    this.attempts.set(key, recentAttempts);
    return true;
  }

  reset(key: string) {
    this.attempts.delete(key);
  }
}

export const apiRateLimiter = new RateLimiter(10, 60000); // 10 requêtes par minute

// Input validation
export function validateEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Le mot de passe doit contenir au moins 8 caractères');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins une majuscule');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins un chiffre');
  }
  if (!/[!@#$%^&*]/.test(password)) {
    errors.push('Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*)');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Prévenir l'injection HTML
    .substring(0, 500); // Limite de longueur
}

export function validateAmount(amount: number): boolean {
  return !isNaN(amount) && isFinite(amount) && amount >= 0 && amount <= 999999.99;
}

export function validateQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity > 0 && quantity <= 10000;
}

// CSRF token management
export function generateCSRFToken(): string {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
}

export function validateCSRFToken(token: string, storedToken: string): boolean {
  return token === storedToken && token.length > 0;
}

// Content Security Policy helper
export function getCSPHeaders() {
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: https:",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' https://frkzmqiincjkmqzcwizr.supabase.co",
    ].join(';'),
  };
}

// HTTPS redirect
export function enforceHTTPS() {
  if (typeof window !== 'undefined' && window.location.protocol === 'http:' && process.env.NODE_ENV === 'production') {
    window.location.protocol = 'https:';
  }
}

// Secure storage
export const secureStorage = {
  setItem(key: string, value: string) {
    try {
      sessionStorage.setItem(`secure_${key}`, value);
    } catch (e) {
      console.error('Failed to set secure storage', e);
    }
  },
  getItem(key: string): string | null {
    try {
      return sessionStorage.getItem(`secure_${key}`);
    } catch (e) {
      console.error('Failed to get secure storage', e);
      return null;
    }
  },
  removeItem(key: string) {
    try {
      sessionStorage.removeItem(`secure_${key}`);
    } catch (e) {
      console.error('Failed to remove secure storage', e);
    }
  },
};
