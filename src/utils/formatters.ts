export const formatMoney = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' FCFA';
};

// Alias pour compatibilité
export const formatCurrency = formatMoney;

export const formatMoneyShort = (amount: number): string => {
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1) + 'M FCFA';
  }
  if (amount >= 1000) {
    return (amount / 1000).toFixed(1) + 'K FCFA';
  }
  return formatMoney(amount);
};

export const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatTime = (time: string): string => {
  return time.slice(0, 5);
};

export const formatDateTime = (date: string, time: string): string => {
  return `${formatDate(date)} à ${formatTime(time)}`;
};

export const calculateCoutUnitaireReel = (
  prixAchat: number,
  quantite: number,
  fraisLot: number
): number => {
  if (quantite <= 0) return 0;
  return (prixAchat * quantite + fraisLot) / quantite;
};

export const calculateMarge = (prixVente: number, coutReel: number): number => {
  if (coutReel <= 0) return 0;
  return ((prixVente - coutReel) / coutReel) * 100;
};

export const calculateBenefice = (
  prixVente: number,
  coutReel: number,
  quantite: number
): number => {
  return (prixVente - coutReel) * quantite;
};
