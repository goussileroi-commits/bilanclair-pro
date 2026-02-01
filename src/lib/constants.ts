// Constantes globales de l'application KING_DIGIT

// ==========================================
// SUPER ADMIN CONFIGURATION
// ==========================================
export const SUPER_ADMIN_EMAIL = "goussileroi@gmail.com";

// ==========================================
// CONTACT & PAYMENT NUMBERS
// ==========================================
export const BUSINESS_CONTACTS = {
  // Numéro WhatsApp principal (Support)
  whatsapp: "2290169468780",
  // Numéros officiels pour le paiement Mobile Money
  // WAA / CELTIS - Numéro officiel
  waa: "+229 01 92 72 85 44",
  // MTN MoMo - Numéro officiel
  mtnMomo: "+229 01 69 46 87 80",
  // MOOV - à venir
  moov: "Bientôt disponible",
};

// Liens des apps de paiement
export const PAYMENT_APP_LINKS = {
  waa: {
    playStore: "https://play.google.com/store/apps/details?id=com.celtis.waa",
    scheme: "wave://",
  },
  mtn: {
    playStore: "https://play.google.com/store/apps/details?id=com.mtn.momo",
    scheme: "momo://",
  },
  moov: {
    playStore: "",
    scheme: "",
  },
};

// ==========================================
// WHATSAPP CONFIGURATION
// ==========================================
export const WHATSAPP_PHONE = BUSINESS_CONTACTS.whatsapp;

// Message par défaut pour WhatsApp
export const WHATSAPP_DEFAULT_MESSAGE =
  "Bonjour KingDigit, je souhaite obtenir un code d'accès pour l'application BilanClair Pro.";

// Lien WhatsApp officiel avec message par défaut
export const WHATSAPP_URL = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`;

// Messages pré-remplis pour WhatsApp
export const WHATSAPP_MESSAGES = {
  subscription: WHATSAPP_DEFAULT_MESSAGE,
  renewal: "Bonjour KingDigit, je souhaite renouveler mon abonnement BilanClair Pro.",
  support: "Bonjour KingDigit, j'ai besoin d'aide avec l'application BilanClair Pro.",
  payment: "Bonjour KingDigit, j'ai effectué un paiement et souhaite recevoir mon code d'accès.",
  paymentReceipt: (plan: string, amount: string) =>
    `Bonjour KingDigit,\n\nJ'ai effectué un paiement de ${amount} FCFA pour le plan ${plan}.\n\nMerci de confirmer et de m'envoyer mon code d'accès.`,
};

// Générer le lien WhatsApp avec un message personnalisé
export function getWhatsAppUrl(message: string = WHATSAPP_DEFAULT_MESSAGE): string {
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(message)}`;
}

// ==========================================
// SUBSCRIPTION CONFIGURATION (Plans officiels)
// ==========================================
export const SUBSCRIPTION_PLANS = {
  pro: {
    name: "Pro",
    monthlyPrice: 2500, // 2500 FCFA/mois
  },
  premium: {
    name: "Premium",
    monthlyPrice: 5000, // 5000 FCFA/mois
  },
};

// Durées officielles
export const SUBSCRIPTION_DURATIONS = [
  { months: 1, label: "1 mois", days: 30 },
  { months: 3, label: "3 mois", days: 90 },
  { months: 6, label: "6 mois", days: 180 },
  { months: 12, label: "1 an", days: 365 },
];

// ==========================================
// APP CONFIGURATION
// ==========================================
export const APP_CONFIG = {
  name: "BilanClair Pro",
  version: "2.0.0",
  company: "KING_DIGIT",
  tagline: "Gestion commerciale simplifiée",
};
