import React from 'react';
import { Vente } from '@/types';
import { formatMoney, formatDate } from '@/utils/formatters';

interface BilanPDFProps {
  type: 'journalier' | 'mensuel' | 'annuel';
  periode: string;
  ventes: Vente[];
  chiffreAffaires: number;
  beneficeBrut: number;
  totalFrais: number;
  beneficeNet: number;
  themeColor: string;
  organizationName?: string;
  ownerName?: string;
}

export const BilanPDF = React.forwardRef<HTMLDivElement, BilanPDFProps>(
  ({ type, periode, ventes, chiffreAffaires, beneficeBrut, totalFrais, beneficeNet, themeColor, organizationName, ownerName }, ref) => {
    
    // Convertir la couleur du thème en valeur hex
    const getThemeColorHex = (color: string) => {
      const colors: Record<string, string> = {
        cyan: '#06b6d4',
        blue: '#3b82f6',
        green: '#22c55e',
        purple: '#a855f7',
        orange: '#f97316',
        red: '#ef4444',
        yellow: '#eab308',
        pink: '#ec4899',
        gray: '#6b7280',
      };
      return colors[color] || colors.cyan;
    };

    const primaryColor = getThemeColorHex(themeColor);
    const today = new Date().toLocaleDateString('fr-FR', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    // Calculer les stats par produit
    const ventesParProduit = ventes.reduce((acc, v) => {
      const key = v.produit_id || v.nom_produit;
      if (!acc[key]) {
        acc[key] = {
          nom: v.nom_produit,
          quantite: 0,
          ca: 0,
          benefice: 0,
          cout_unitaire: v.cout_unitaire_reel,
          prix_vente_moyen: 0,
          ventes: [],
        };
      }
      acc[key].quantite += v.quantite_vendue;
      acc[key].ca += v.chiffre_affaires;
      acc[key].benefice += v.benefice_ligne;
      acc[key].ventes.push(v);
      acc[key].prix_vente_moyen = acc[key].ca / acc[key].quantite;
      return acc;
    }, {} as Record<string, { nom: string; quantite: number; ca: number; benefice: number; cout_unitaire: number; prix_vente_moyen: number; ventes: Vente[] }>);

    const margeGlobale = chiffreAffaires > 0 ? ((beneficeBrut / chiffreAffaires) * 100).toFixed(1) : '0.0';

    const getTypePeriode = () => {
      switch (type) {
        case 'journalier': return 'Bilan Journalier';
        case 'mensuel': return 'Bilan Mensuel';
        case 'annuel': return 'Bilan Annuel';
      }
    };

    // Limiter les ventes affichées pour éviter un PDF trop long
    const maxVentesDisplay = type === 'journalier' ? 30 : 20;
    const ventesToDisplay = ventes.slice(0, maxVentesDisplay);
    const hasMoreVentes = ventes.length > maxVentesDisplay;

    // Styles communs optimisés pour A4 (210mm x 297mm)
    const styles = {
      container: {
        fontFamily: 'Arial, Helvetica, sans-serif',
        backgroundColor: '#ffffff',
        color: '#1f2937',
        padding: '20px',
        width: '210mm',
        minHeight: '297mm',
        boxSizing: 'border-box' as const,
        fontSize: '10pt',
        lineHeight: 1.4,
      },
      header: {
        display: 'flex' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'flex-start' as const,
        borderBottom: `2px solid ${primaryColor}`,
        paddingBottom: '12px',
        marginBottom: '16px',
      },
      logo: {
        fontSize: '20pt',
        fontWeight: 'bold' as const,
        color: primaryColor,
        margin: 0,
      },
      subtitle: {
        fontSize: '8pt',
        color: '#6b7280',
        margin: '4px 0 0 0',
      },
      typeperiode: {
        fontSize: '14pt',
        fontWeight: '600' as const,
        color: '#374151',
        margin: 0,
        textAlign: 'right' as const,
      },
      periode: {
        fontSize: '10pt',
        color: '#6b7280',
        margin: '4px 0 0 0',
        textAlign: 'right' as const,
      },
      // Grille 2x2 pour les KPIs (meilleur rendu mobile et A4)
      kpiGrid: {
        display: 'grid' as const,
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '10px',
        marginBottom: '20px',
      },
      kpiBox: {
        backgroundColor: '#f3f4f6',
        borderRadius: '6px',
        padding: '12px',
        textAlign: 'center' as const,
      },
      kpiBoxPrimary: {
        backgroundColor: primaryColor,
        borderRadius: '6px',
        padding: '12px',
        textAlign: 'center' as const,
      },
      kpiLabel: {
        fontSize: '8pt',
        color: '#6b7280',
        margin: 0,
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px',
      },
      kpiLabelWhite: {
        fontSize: '8pt',
        color: 'rgba(255,255,255,0.85)',
        margin: 0,
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px',
      },
      kpiValue: {
        fontSize: '16pt',
        fontWeight: 'bold' as const,
        color: '#1f2937',
        margin: '4px 0 0 0',
      },
      kpiValueWhite: {
        fontSize: '16pt',
        fontWeight: 'bold' as const,
        color: '#ffffff',
        margin: '4px 0 0 0',
      },
      kpiValueRed: {
        fontSize: '16pt',
        fontWeight: 'bold' as const,
        color: '#ef4444',
        margin: '4px 0 0 0',
      },
      sectionTitle: {
        fontSize: '11pt',
        fontWeight: '600' as const,
        color: '#374151',
        marginBottom: '10px',
        paddingBottom: '6px',
        borderBottom: '1px solid #e5e7eb',
      },
      table: {
        width: '100%',
        borderCollapse: 'collapse' as const,
        fontSize: '9pt',
        marginBottom: '20px',
      },
      th: {
        padding: '8px 6px',
        textAlign: 'left' as const,
        borderBottom: '1.5px solid #d1d5db',
        fontWeight: '600' as const,
        color: '#374151',
        backgroundColor: '#f9fafb',
      },
      thRight: {
        padding: '8px 6px',
        textAlign: 'right' as const,
        borderBottom: '1.5px solid #d1d5db',
        fontWeight: '600' as const,
        color: '#374151',
        backgroundColor: '#f9fafb',
      },
      thCenter: {
        padding: '8px 6px',
        textAlign: 'center' as const,
        borderBottom: '1.5px solid #d1d5db',
        fontWeight: '600' as const,
        color: '#374151',
        backgroundColor: '#f9fafb',
      },
      td: {
        padding: '6px',
        borderBottom: '1px solid #e5e7eb',
      },
      tdRight: {
        padding: '6px',
        textAlign: 'right' as const,
        borderBottom: '1px solid #e5e7eb',
      },
      tdCenter: {
        padding: '6px',
        textAlign: 'center' as const,
        borderBottom: '1px solid #e5e7eb',
      },
      footer: {
        borderTop: '1px solid #e5e7eb',
        paddingTop: '12px',
        marginTop: 'auto',
        display: 'flex' as const,
        justifyContent: 'space-between' as const,
        color: '#9ca3af',
        fontSize: '8pt',
      },
    };

    return (
      <div ref={ref} id="bilan-pdf" style={styles.container}>
        {/* En-tête */}
        <div style={styles.header}>
          <div>
            <h1 style={styles.logo}>
              📊 {organizationName || 'BILAN APP'}
            </h1>
            <p style={styles.subtitle}>
              {ownerName ? `Propriétaire : ${ownerName}` : 'Gestion commerciale'}
            </p>
          </div>
          <div>
            <p style={styles.typeperiode}>{getTypePeriode()}</p>
            <p style={styles.periode}>{periode}</p>
          </div>
        </div>

        {/* KPIs en grille 2x2 */}
        <div style={styles.kpiGrid}>
          <div style={styles.kpiBox}>
            <p style={styles.kpiLabel}>Chiffre d'affaires</p>
            <p style={styles.kpiValue}>{formatMoney(chiffreAffaires)}</p>
          </div>
          <div style={styles.kpiBox}>
            <p style={styles.kpiLabel}>Marge globale</p>
            <p style={styles.kpiValue}>{margeGlobale}%</p>
          </div>
          <div style={styles.kpiBox}>
            <p style={styles.kpiLabel}>Frais</p>
            <p style={styles.kpiValueRed}>-{formatMoney(totalFrais)}</p>
          </div>
          <div style={styles.kpiBoxPrimary}>
            <p style={styles.kpiLabelWhite}>Bénéfice Net</p>
            <p style={styles.kpiValueWhite}>
              {beneficeNet >= 0 ? '+' : ''}{formatMoney(beneficeNet)}
            </p>
          </div>
        </div>

        {/* Résumé par produit - tableau simplifié */}
        <h2 style={styles.sectionTitle}>📦 Résumé par produit</h2>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Produit</th>
              <th style={styles.thCenter}>Qté</th>
              <th style={styles.thRight}>CA</th>
              <th style={{ ...styles.thRight, color: primaryColor }}>Bénéfice</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(ventesParProduit).map(([key, data], index) => (
              <tr key={key} style={{ backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                <td style={{ ...styles.td, fontWeight: '500', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {data.nom}
                </td>
                <td style={styles.tdCenter}>{data.quantite}</td>
                <td style={styles.tdRight}>{formatMoney(data.ca)}</td>
                <td style={{ 
                  ...styles.tdRight, 
                  fontWeight: 'bold',
                  color: data.benefice >= 0 ? primaryColor : '#ef4444' 
                }}>
                  {data.benefice >= 0 ? '+' : ''}{formatMoney(data.benefice)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ backgroundColor: '#f3f4f6' }}>
              <td style={{ ...styles.td, fontWeight: 'bold', borderTop: '1.5px solid #d1d5db' }}>TOTAL</td>
              <td style={{ ...styles.tdCenter, fontWeight: 'bold', borderTop: '1.5px solid #d1d5db' }}>
                {Object.values(ventesParProduit).reduce((sum, d) => sum + d.quantite, 0)}
              </td>
              <td style={{ ...styles.tdRight, fontWeight: 'bold', borderTop: '1.5px solid #d1d5db' }}>
                {formatMoney(chiffreAffaires)}
              </td>
              <td style={{ 
                ...styles.tdRight, 
                fontWeight: 'bold', 
                borderTop: '1.5px solid #d1d5db',
                color: beneficeBrut >= 0 ? primaryColor : '#ef4444'
              }}>
                {beneficeBrut >= 0 ? '+' : ''}{formatMoney(beneficeBrut)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* Historique des ventes - version compacte */}
        {ventes.length > 0 && (
          <>
            <h2 style={styles.sectionTitle}>
              📋 Dernières ventes ({ventesToDisplay.length}{hasMoreVentes ? ` sur ${ventes.length}` : ''})
            </h2>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Produit</th>
                  <th style={styles.thCenter}>Qté</th>
                  <th style={styles.thRight}>CA</th>
                  <th style={{ ...styles.thRight, color: primaryColor }}>Bénéf.</th>
                </tr>
              </thead>
              <tbody>
                {ventesToDisplay.map((v, index) => (
                  <tr key={v.id} style={{ backgroundColor: index % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                    <td style={{ ...styles.td, whiteSpace: 'nowrap', fontSize: '8pt' }}>
                      {formatDate(v.date)}
                    </td>
                    <td style={{ ...styles.td, maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {v.nom_produit}
                    </td>
                    <td style={styles.tdCenter}>{v.quantite_vendue}</td>
                    <td style={styles.tdRight}>{formatMoney(v.chiffre_affaires)}</td>
                    <td style={{ 
                      ...styles.tdRight, 
                      fontWeight: 'bold',
                      color: v.benefice_ligne >= 0 ? primaryColor : '#ef4444',
                      fontSize: '8pt',
                    }}>
                      {v.benefice_ligne >= 0 ? '+' : ''}{formatMoney(v.benefice_ligne)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hasMoreVentes && (
              <p style={{ fontSize: '8pt', color: '#9ca3af', textAlign: 'center', margin: '0 0 16px 0' }}>
                ... et {ventes.length - maxVentesDisplay} autres ventes
              </p>
            )}
          </>
        )}

        {/* Pied de page */}
        <div style={styles.footer}>
          <span>Généré le {today}</span>
          <span>{organizationName || 'BILAN APP'} - Gestion commerciale</span>
        </div>
      </div>
    );
  }
);

BilanPDF.displayName = 'BilanPDF';
