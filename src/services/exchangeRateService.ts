// Service pour gérer les taux de change - Architecture robuste inspirée d'un code qui fonctionne
import { scrapeBankPage } from './puppeteerApi';
import { parseExchangeRates, ExchangeRate, BankRates } from './exchangeRateParser';

// Configuration des banques
const BANKS_CONFIG = [
  {
    name: 'Bank Populaire',
    url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate'
  },
  {
    name: 'Attijariwafa Bank', 
    url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise'
  }
];

export class ExchangeRateService {
  
  // Méthode pour obtenir les taux de change en scrapant directement
  static async getExchangeRates(): Promise<BankRates[]> {
    console.log('🏦 Starting real-time exchange rates scraping...');
    
    const results: BankRates[] = [];
    const errors: string[] = [];
    
    // Scraper chaque banque en parallèle
    const bankPromises = BANKS_CONFIG.map(async (bank) => {
      try {
        console.log(`🔄 Scraping ${bank.name}...`);
        
        // Utiliser l'API de scraping générique
        const scrapingResult = await scrapeBankPage(bank.name, bank.url);
        
        if (!scrapingResult.success || !scrapingResult.data) {
          throw new Error(`No data received from ${bank.name}`);
        }
        
        // Parser intelligemment le HTML
        const rates = parseExchangeRates(scrapingResult.data, bank.name);
        
        if (rates.length === 0) {
          throw new Error(`No exchange rates found in ${bank.name} HTML`);
        }
        
        // Valider que nous avons au moins USD et EUR
        const usdRate = rates.find(r => r.currency === 'USD');
        const eurRate = rates.find(r => r.currency === 'EUR');
        
        if (!usdRate || !eurRate) {
          throw new Error(`Missing required currencies in ${bank.name}: USD=${!!usdRate}, EUR=${!!eurRate}`);
        }
        
        const bankRates: BankRates = {
          bankName: bank.name,
          rates,
          lastUpdated: new Date().toLocaleString('fr-FR')
        };
        
        console.log(`✅ Successfully scraped ${bank.name}: ${rates.length} rates`);
        return bankRates;
        
      } catch (error) {
        const errorMsg = `❌ ${bank.name} failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
        console.error(errorMsg);
        errors.push(errorMsg);
        return null;
      }
    });
    
    // Attendre tous les résultats avec un timeout
    const bankResults = await Promise.race([
      Promise.all(bankPromises),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Scraping timeout')), 15000))
    ]) as (BankRates | null)[];
    
    // Filtrer les résultats valides
    bankResults.forEach(result => {
      if (result) {
        results.push(result);
      }
    });
    
    // Validation finale
    if (results.length === 0) {
      const allErrors = errors.join('; ');
      throw new Error(`All banks failed to provide data: ${allErrors}`);
    }
    
    if (results.length < BANKS_CONFIG.length) {
      console.warn(`⚠️ Only ${results.length}/${BANKS_CONFIG.length} banks succeeded: ${errors.join('; ')}`);
    }
    
    console.log(`🎉 Exchange rates scraping completed: ${results.length} banks, ${results.reduce((acc, bank) => acc + bank.rates.length, 0)} total rates`);
    
    return results;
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