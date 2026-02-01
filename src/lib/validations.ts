import { z } from 'zod';

/**
 * Validation schemas for product data
 */
export const productSchema = z.object({
  nom_produit: z
    .string()
    .min(1, 'Le nom du produit est requis')
    .max(255, 'Le nom du produit ne doit pas dépasser 255 caractères')
    .trim(),
  prix_achat_unitaire: z
    .number()
    .min(0, 'Le prix ne peut pas être négatif')
    .max(9999999.99, 'Le prix est trop élevé')
    .finite('Valeur invalide'),
  quantite_achetee: z
    .number()
    .int('La quantité doit être un entier')
    .min(1, 'La quantité doit être au moins 1')
    .max(999999, 'Quantité trop élevée'),
  frais_lot: z
    .number()
    .min(0, 'Les frais ne peuvent pas être négatifs')
    .max(9999999.99, 'Les frais sont trop élevés')
    .finite('Valeur invalide'),
  prix_vente_prevu: z
    .number()
    .min(0, 'Le prix ne peut pas être négatif')
    .max(9999999.99, 'Le prix est trop élevé')
    .finite('Valeur invalide'),
  cout_unitaire_reel: z
    .number()
    .min(0, 'Le coût ne peut pas être négatif')
    .max(9999999.99, 'Le coût est trop élevé')
    .finite('Valeur invalide'),
});

/**
 * Validation schemas for sale data
 */
export const venteSchema = z.object({
  quantite_vendue: z
    .number()
    .int('La quantité doit être un entier')
    .min(1, 'Au moins 1 unité requise')
    .max(999999, 'Quantité trop élevée'),
  prix_vente_unitaire: z
    .number()
    .min(0, 'Le prix ne peut pas être négatif')
    .max(9999999.99, 'Le prix est trop élevé')
    .finite('Valeur invalide'),
  nom_produit: z
    .string()
    .min(1, 'Le nom du produit est requis')
    .max(255)
    .trim(),
  cout_unitaire_reel: z
    .number()
    .min(0)
    .max(9999999.99)
    .finite(),
  chiffre_affaires: z
    .number()
    .min(0)
    .max(99999999.99)
    .finite(),
  benefice_ligne: z
    .number()
    .min(-99999999.99)
    .max(99999999.99)
    .finite(),
});

/**
 * Validation schemas for expense (frais) data
 */
export const fraisSchema = z.object({
  description: z
    .string()
    .min(1, 'La description est requise')
    .max(500, 'La description ne doit pas dépasser 500 caractères')
    .trim(),
  montant: z
    .number()
    .min(0, 'Le montant ne peut pas être négatif')
    .max(9999999.99, 'Le montant est trop élevé')
    .finite('Valeur invalide'),
  type: z.enum(['transport', 'taxes', 'divers', 'autre']),
  date: z.string().refine(
    (val) => !isNaN(Date.parse(val)),
    'Date invalide'
  ),
});

/**
 * Helper function to safely parse numeric input
 */
export const safeParseFloat = (value: string | number, fallback = 0): number => {
  if (typeof value === 'number') {
    return isFinite(value) ? value : fallback;
  }
  const parsed = parseFloat(value);
  return isFinite(parsed) ? parsed : fallback;
};

/**
 * Helper function to safely parse integer input
 */
export const safeParseInt = (value: string | number, fallback = 0): number => {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : fallback;
  }
  const parsed = parseInt(value, 10);
  return isFinite(parsed) ? parsed : fallback;
};

/**
 * Validate and return product data or throw with user-friendly error
 */
export const validateProduct = (data: unknown) => {
  const result = productSchema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  return result.data;
};

/**
 * Validate and return vente data or throw with user-friendly error
 */
export const validateVente = (data: unknown) => {
  const result = venteSchema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  return result.data;
};

/**
 * Validate and return frais data or throw with user-friendly error
 */
export const validateFrais = (data: unknown) => {
  const result = fraisSchema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.errors[0];
    throw new Error(firstError.message);
  }
  return result.data;
};
