import { scrapeWithRetry, extractMultipleRates, validateExchangeRates, log } from '../utils/scraping-utils';

// Configuration spécifique à Attijariwafa Bank
const ATTIJARIWAFA_CONFIG = {
  name: 'Attijariwafa Bank',
  url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise',
  selectors: {
    // ⚠️ Ces sélecteurs doivent être adaptés selon la structure HTML réelle du site
    // Vous devrez inspecter le site pour obtenir les vrais sélecteurs
    usdBuy: 'table tr:contains("USD") td:nth-child(2)',
    usdSell: 'table tr:contains("USD") td:nth-child(3)',
    eurBuy: 'table tr:contains("EUR") td:nth-child(2)',
    eurSell: 'table tr:contains("EUR") td:nth-child(3)',
    
    // Sélecteurs alternatifs
    usdBuyAlt: '.devise-usd .achat',
    usdSellAlt: '.devise-usd .vente',
    eurBuyAlt: '.devise-eur .achat',
    eurSellAlt: '.devise-eur .vente'
  },
};

export interface ExchangeRate {
  currency: string;
  buyRate: number;
  sellRate: number;
  change?: number;
  changePercent?: number;
}

// Fonction de scraping spécifique à Attijariwafa Bank
async function scrapeAttijariwafaPage(page: any): Promise<ExchangeRate[]> {
  log('info', 'Starting Attijariwafa Bank page scraping');
  
  // Attendre que la page soit complètement chargée
  try {
    await page.waitForSelector('table, .cours-devise, .exchange-rates, .taux-change', { timeout: 10000 });
  } catch (error) {
    log('warn', 'Timeout waiting for selector, proceeding anyway');
  }
  
  // Extraction avancée des taux de change
  const rates = await page.evaluate(() => {
    const extractRateFromText = (text: string): number => {
      if (!text) return 0;
      
      // Nettoyer le texte et extraire le nombre
      const cleaned = text.replace(/[^\d.,]/g, '').replace(',', '.');
      const rate = parseFloat(cleaned);
      
      // Validation : les taux MAD doivent être dans une plage raisonnable
      if (isNaN(rate) || rate < 5 || rate > 20) {
        return 0;
      }
      
      return rate;
    };
    
    const findRateByMultipleMethods = (currency: string, type: 'buy' | 'sell'): number => {
      const currencyLower = currency.toLowerCase();
      
      // Méthode 1: Chercher dans les tableaux avec différentes structures
      const tables = document.querySelectorAll('table');
      for (const table of tables) {
        const rows = table.querySelectorAll('tr');
        for (const row of rows) {
          const cells = row.querySelectorAll('td, th');
          
          // Chercher la devise dans toutes les cellules
          for (let i = 0; i < cells.length; i++) {
            const cellText = cells[i]?.textContent?.trim().toLowerCase() || '';
            
            if (cellText.includes(currencyLower)) {
              // Devise trouvée, chercher les taux dans les cellules suivantes
              for (let j = i + 1; j < cells.length; j++) {
                const rate = extractRateFromText(cells[j]?.textContent || '');
                if (rate > 0) {
                  // Si c'est le premier taux trouvé après la devise, considérer comme achat
                  // Si c'est le deuxième, considérer comme vente
                  if ((type === 'buy' && j === i + 1) || (type === 'sell' && j === i + 2)) {
                    return rate;
                  }
                  // Si structure différente, prendre le premier taux valide
                  if (j === i + 1) return rate;
                }
              }
            }
          }
        }
      }
      
      // Méthode 2: Chercher par classes CSS spécifiques
      const classSelectors = [
        `.${currencyLower}-${type}`,
        `.${currencyLower} .${type}`,
        `.devise-${currencyLower} .${type === 'buy' ? 'achat' : 'vente'}`,
        `.currency-${currencyLower} .${type === 'buy' ? 'buy' : 'sell'}`,
        `[data-currency="${currencyLower}"] .${type}`,
        `[data-devise="${currencyLower}"] .${type === 'buy' ? 'achat' : 'vente'}`
      ];
      
      for (const selector of classSelectors) {
        const element = document.querySelector(selector);
        if (element) {
          const rate = extractRateFromText(element.textContent || '');
          if (rate > 0) return rate;
        }
      }
      
      // Méthode 3: Recherche intelligente par contenu et structure
      const allElements = document.querySelectorAll('div, span, td, th, p');
      for (const element of allElements) {
        const text = element.textContent?.trim().toLowerCase() || '';
        
        // Chercher les patterns de devises avec taux
        const currencyPattern = new RegExp(`${currencyLower}[^\\d]*([\\d,\\.]+)[^\\d]*([\\d,\\.]+)`, 'i');
        const match = text.match(currencyPattern);
        
        if (match) {
          const rate1 = extractRateFromText(match[1]);
          const rate2 = extractRateFromText(match[2]);
          
          if (rate1 > 0 && rate2 > 0) {
            // Le taux d'achat est généralement plus bas que le taux de vente
            const buyRate = Math.min(rate1, rate2);
            const sellRate = Math.max(rate1, rate2);
            
            return type === 'buy' ? buyRate : sellRate;
          }
        }
      }
      
      return 0;
    };
    
    // Extraire tous les taux
    const usdBuy = findRateByMultipleMethods('USD', 'buy');
    const usdSell = findRateByMultipleMethods('USD', 'sell');
    const eurBuy = findRateByMultipleMethods('EUR', 'buy');
    const eurSell = findRateByMultipleMethods('EUR', 'sell');
    
    return { usdBuy, usdSell, eurBuy, eurSell };
  });
  
  log('info', 'Extracted rates from Attijariwafa Bank', rates);
  
  // Validation stricte : tous les taux doivent être présents
  if (!rates.usdBuy || !rates.usdSell || !rates.eurBuy || !rates.eurSell) {
    throw new Error(`Taux manquants pour Attijariwafa Bank: USD(${rates.usdBuy}/${rates.usdSell}), EUR(${rates.eurBuy}/${rates.eurSell})`);
  }
  
  // Validation de cohérence : vente > achat
  if (rates.usdBuy >= rates.usdSell || rates.eurBuy >= rates.eurSell) {
    throw new Error(`Taux incohérents pour Attijariwafa Bank: USD(${rates.usdBuy}>=?${rates.usdSell}), EUR(${rates.eurBuy}>=?${rates.eurSell})`);
  }
  
  // Construire le résultat final
  const result: ExchangeRate[] = [
    {
      currency: 'USD',
      buyRate: rates.usdBuy,
      sellRate: rates.usdSell,
      change: 0, // TODO: Calculer le vrai changement historique
      changePercent: 0
    },
    {
      currency: 'EUR',
      buyRate: rates.eurBuy,
      sellRate: rates.eurSell,
      change: 0, // TODO: Calculer le vrai changement historique
      changePercent: 0
    }
  ];
  
  // Validation des données
  if (!validateExchangeRates(result)) {
    log('error', 'Invalid exchange rates detected', result);
    throw new Error('Invalid exchange rates extracted');
  }
  
  log('info', 'Attijariwafa Bank scraping completed successfully', result);
  return result;
}

// Fonction principale exportée
export async function scrapeAttijariwafa(): Promise<ExchangeRate[]> {
  log('info', `Starting ${ATTIJARIWAFA_CONFIG.name} scraping`);
  
  const result = await scrapeWithRetry(
    ATTIJARIWAFA_CONFIG.url,
    scrapeAttijariwafaPage,
    ATTIJARIWAFA_CONFIG.name
  );
  
  if (result.success) {
    return result.data as ExchangeRate[];
  } else {
    log('error', `${ATTIJARIWAFA_CONFIG.name} scraping failed completely`, result.error);
    throw new Error(`Impossible de récupérer les taux de ${ATTIJARIWAFA_CONFIG.name}: ${result.error}`);
  }
}
