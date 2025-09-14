// Service pour gérer les taux de change
// Note: Le scraping avec Puppeteer doit être fait côté serveur (Supabase Edge Functions)

interface ExchangeRate {
  currency: string;
  buyRate: number;
  sellRate: number;
  change?: number;
  changePercent?: number;
}

interface BankRates {
  bankName: string;
  rates: ExchangeRate[];
  lastUpdated: string;
}

// NOTE: Toutes les données mock ont été supprimées
// L'application utilise maintenant uniquement les données réelles scrapées

export class ExchangeRateService {
  
  // Méthode pour obtenir les taux de change depuis l'API Vercel
  static async getExchangeRates(): Promise<BankRates[]> {
    // Détecter l'environnement pour construire l'URL
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? 'https://your-app-name.vercel.app' // À remplacer par votre URL Vercel
      : 'http://localhost:8080';
      
    const response = await fetch(`${baseUrl}/api/exchange-rates`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Cache côté client pour éviter les requêtes excessives
      cache: 'no-cache',
    });

    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    
    // Validation stricte des données
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Aucune donnée de taux de change reçue de l\'API');
    }

    // Validation des données de chaque banque
    for (const bank of data) {
      if (!bank.bankName || !Array.isArray(bank.rates) || bank.rates.length === 0) {
        throw new Error(`Données invalides pour la banque: ${bank.bankName || 'Inconnue'}`);
      }
      
      for (const rate of bank.rates) {
        if (!rate.currency || typeof rate.buyRate !== 'number' || typeof rate.sellRate !== 'number') {
          throw new Error(`Taux invalide pour ${rate.currency} chez ${bank.bankName}`);
        }
        
        if (rate.buyRate <= 0 || rate.sellRate <= 0 || rate.buyRate >= rate.sellRate) {
          throw new Error(`Taux incohérents pour ${rate.currency}: achat=${rate.buyRate}, vente=${rate.sellRate}`);
        }
      }
    }

    console.log('✅ Données réelles de taux de change validées et récupérées');
    return data;
  }

  // Méthode pour préparer les données de comparaison
  static prepareComparisonData(bankRates: BankRates[]) {
    if (bankRates.length < 2) return [];

    const bp = bankRates.find(bank => bank.bankName.includes('Populaire'));
    const att = bankRates.find(bank => bank.bankName.includes('Attijariwafa'));

    if (!bp || !att) return [];

    const comparison = [];
    
    // Comparer USD
    const bpUsd = bp.rates.find(rate => rate.currency === 'USD');
    const attUsd = att.rates.find(rate => rate.currency === 'USD');
    
    if (bpUsd && attUsd) {
      comparison.push({
        currency: 'USD',
        bankPopulaire: { buy: bpUsd.buyRate, sell: bpUsd.sellRate },
        attijariwafa: { buy: attUsd.buyRate, sell: attUsd.sellRate }
      });
    }

    // Comparer EUR
    const bpEur = bp.rates.find(rate => rate.currency === 'EUR');
    const attEur = att.rates.find(rate => rate.currency === 'EUR');
    
    if (bpEur && attEur) {
      comparison.push({
        currency: 'EUR',
        bankPopulaire: { buy: bpEur.buyRate, sell: bpEur.sellRate },
        attijariwafa: { buy: attEur.buyRate, sell: attEur.sellRate }
      });
    }

    return comparison;
  }
}

// Configuration pour Supabase Edge Function (à créer)
export const SUPABASE_FUNCTION_CONFIG = {
  functionName: 'scrape-exchange-rates',
  endpoints: {
    bankPopulaire: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate',
    attijariwafa: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise'
  }
};

/*
Pour implémenter le scraping réel avec Puppeteer, vous devrez créer une Supabase Edge Function.
Cette fonction utilisera Puppeteer pour scraper les sites des banques et retourner les données formatées.

Étapes d'implémentation:
1. Créer le fichier: supabase/functions/scrape-exchange-rates/index.ts
2. Installer les dépendances Puppeteer dans votre Edge Function
3. Implémenter la logique de scraping pour chaque site
4. Mettre à jour ce service pour appeler votre Edge Function
5. Gérer l'authentification et les CORS

La fonction devra extraire les taux MAD/USD et MAD/EUR depuis:
- Bank Populaire: https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate  
- Attijariwafa: https://attijarinet.attijariwafa.com/particulier/public/coursdevise
*/