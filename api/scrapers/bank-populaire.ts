import { scrapeWithRetry, extractMultipleRates, validateExchangeRates, log } from '../utils/scraping-utils';

// Configuration spécifique à Bank Populaire
const BANK_POPULAIRE_CONFIG = {
  name: 'Bank Populaire',
  url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate',
  selectors: {
    // Sélecteurs génériques pour tableaux de taux de change
    table: 'table, .exchange-table, .currency-table, .taux-change',
    usdRow: 'tr:contains("USD"), tr:contains("dollar"), tr:contains("Dollar")',
    eurRow: 'tr:contains("EUR"), tr:contains("euro"), tr:contains("Euro")',
    
    // Sélecteurs alternatifs par classes CSS
    usdBuy: '.usd .buy, .dollar .achat, .USD .buy-rate',
    usdSell: '.usd .sell, .dollar .vente, .USD .sell-rate',
    eurBuy: '.eur .buy, .euro .achat, .EUR .buy-rate',
    eurSell: '.eur .sell, .euro .vente, .EUR .sell-rate'
  }
};

export interface ExchangeRate {
  currency: string;
  buyRate: number;
  sellRate: number;
  change?: number;
  changePercent?: number;
}

// Fonction de scraping spécifique à Bank Populaire
async function scrapeBankPopulairePage(page: any): Promise<ExchangeRate[]> {
  log('info', 'Starting Bank Populaire page scraping');
  
  // Attendre que la page soit complètement chargée
  try {
    // Attendre un élément spécifique qui indique que la page est chargée
    await page.waitForSelector('table, .currency-table, .exchange-rates', { timeout: 10000 });
  } catch (error) {
    log('warn', 'Timeout waiting for selector, proceeding anyway');
  }
  
  // Extraction avancée des taux de change
  const rates = await page.evaluate(() => {
    // Fonction d'extraction de taux à partir de texte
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
    
    const findRateInTable = (currency: string, type: 'buy' | 'sell'): number => {
      const currencyPattern = new RegExp(currency, 'i');
      
      // Chercher dans tous les tableaux
      const tables = document.querySelectorAll('table');
      
      for (const table of tables) {
        const rows = table.querySelectorAll('tr');
        
        for (const row of rows) {
          const cells = row.querySelectorAll('td, th');
          
          // Vérifier chaque cellule pour la devise
          for (let i = 0; i < cells.length; i++) {
            const cellText = cells[i]?.textContent?.trim() || '';
            
            if (currencyPattern.test(cellText)) {
              // Devise trouvée, chercher les taux dans les cellules suivantes
              const buyIndex = type === 'buy' ? i + 1 : i + 2;
              const sellIndex = type === 'sell' ? i + 2 : i + 1;
              
              if (type === 'buy' && cells[buyIndex]) {
                const rate = extractRateFromText(cells[buyIndex].textContent || '');
                if (rate > 0) return rate;
              } else if (type === 'sell' && cells[sellIndex]) {
                const rate = extractRateFromText(cells[sellIndex].textContent || '');
                if (rate > 0) return rate;
              }
              
              // Essayer aussi en inversant l'ordre
              if (type === 'buy' && cells[sellIndex]) {
                const rate = extractRateFromText(cells[sellIndex].textContent || '');
                if (rate > 0) return rate;
              } else if (type === 'sell' && cells[buyIndex]) {
                const rate = extractRateFromText(cells[buyIndex].textContent || '');
                if (rate > 0) return rate;
              }
            }
          }
        }
      }
      
      return 0;
    };
    
    // Chercher aussi par classes CSS
    const findRateByClass = (currency: string, type: 'buy' | 'sell'): number => {
      const selectors = [
        `.${currency.toLowerCase()}-${type}`,
        `.${currency.toLowerCase()} .${type}`,
        `.${currency.toLowerCase()} .${type === 'buy' ? 'achat' : 'vente'}`,
        `[data-currency="${currency}"] .${type}`,
        `[data-devise="${currency}"] .${type === 'buy' ? 'achat' : 'vente'}`
      ];
      
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
          const rate = extractRateFromText(element.textContent || '');
          if (rate > 0) return rate;
        }
      }
      
      return 0;
    };
    
    // Extraire tous les taux
    const usdBuy = findRateInTable('USD', 'buy') || findRateByClass('USD', 'buy');
    const usdSell = findRateInTable('USD', 'sell') || findRateByClass('USD', 'sell');
    const eurBuy = findRateInTable('EUR', 'buy') || findRateByClass('EUR', 'buy');
    const eurSell = findRateInTable('EUR', 'sell') || findRateByClass('EUR', 'sell');
    
    return { usdBuy, usdSell, eurBuy, eurSell };
  });
  
  log('info', 'Extracted rates from Bank Populaire', rates);
  
  // Validation stricte : tous les taux doivent être présents
  if (!rates.usdBuy || !rates.usdSell || !rates.eurBuy || !rates.eurSell) {
    throw new Error(`Taux manquants pour Bank Populaire: USD(${rates.usdBuy}/${rates.usdSell}), EUR(${rates.eurBuy}/${rates.eurSell})`);
  }
  
  // Validation de cohérence : vente > achat
  if (rates.usdBuy >= rates.usdSell || rates.eurBuy >= rates.eurSell) {
    throw new Error(`Taux incohérents pour Bank Populaire: USD(${rates.usdBuy}>=?${rates.usdSell}), EUR(${rates.eurBuy}>=?${rates.eurSell})`);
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
  
  log('info', 'Bank Populaire scraping completed successfully', result);
  return result;
}

// Fonction principale exportée
export async function scrapeBankPopulaire(): Promise<ExchangeRate[]> {
  log('info', `Starting ${BANK_POPULAIRE_CONFIG.name} scraping`);
  
  const result = await scrapeWithRetry(
    BANK_POPULAIRE_CONFIG.url,
    scrapeBankPopulairePage,
    BANK_POPULAIRE_CONFIG.name
  );
  
  if (result.success) {
    return result.data as ExchangeRate[];
  } else {
    log('error', `${BANK_POPULAIRE_CONFIG.name} scraping failed completely`, result.error);
    throw new Error(`Impossible de récupérer les taux de ${BANK_POPULAIRE_CONFIG.name}: ${result.error}`);
  }
}
