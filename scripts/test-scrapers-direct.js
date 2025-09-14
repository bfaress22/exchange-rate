#!/usr/bin/env node

/**
 * Script pour tester directement les fonctions de scraping
 * Simule un environnement Node.js pour tester nos scrapers
 */

const puppeteer = require('puppeteer-core');

// Simulation de @sparticuz/chromium pour les tests locaux
const chromium = {
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--no-zygote',
    '--single-process',
    '--disable-gpu'
  ],
  defaultViewport: { width: 1280, height: 720 },
  headless: true,
  buildNumber: '113.0.5672.93'
};

// Couleurs pour l'affichage
const COLORS = {
  RESET: '\x1b[0m',
  BRIGHT: '\x1b[1m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  MAGENTA: '\x1b[35m',
  CYAN: '\x1b[36m'
};

function log(color, message, data = null) {
  console.log(`${color}${message}${COLORS.RESET}`);
  if (data) {
    console.log(JSON.stringify(data, null, 2));
  }
}

// Simulation des utilitaires de scraping
const SCRAPING_CONFIG = {
  timeout: 30000,
  waitTime: 2000,
  retries: 3,
  retryDelay: 2000,
};

async function getBrowser() {
  try {
    log(COLORS.BLUE, 'Lancement du navigateur local...');
    
    // Essayer d'utiliser Chromium local ou Chrome installé
    const browser = await puppeteer.launch({
      headless: true,
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      // Essayer différents paths pour l'exécutable
      executablePath: process.platform === 'win32' 
        ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
        : process.platform === 'darwin'
        ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        : '/usr/bin/google-chrome',
    });
    
    log(COLORS.GREEN, 'Navigateur lancé avec succès');
    return browser;
  } catch (error) {
    log(COLORS.YELLOW, 'Chrome pas trouvé, essai avec Chromium...');
    
    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: chromium.args,
        defaultViewport: chromium.defaultViewport,
      });
      
      log(COLORS.GREEN, 'Chromium lancé avec succès');
      return browser;
    } catch (error2) {
      log(COLORS.RED, 'Erreur de lancement du navigateur:', error2.message);
      throw error2;
    }
  }
}

async function scrapePage(url, scrapeFunction, bankName) {
  let browser = null;
  
  for (let attempt = 1; attempt <= SCRAPING_CONFIG.retries; attempt++) {
    try {
      log(COLORS.YELLOW, `Tentative ${attempt} pour ${bankName}...`);
      
      browser = await getBrowser();
      const page = await browser.newPage();
      
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: SCRAPING_CONFIG.timeout
      });
      
      await new Promise(resolve => setTimeout(resolve, SCRAPING_CONFIG.waitTime));
      
      const data = await scrapeFunction(page);
      
      log(COLORS.GREEN, `✅ ${bankName} scraping réussi à la tentative ${attempt}`);
      return { success: true, data };
      
    } catch (error) {
      log(COLORS.RED, `❌ ${bankName} échec tentative ${attempt}:`, error.message);
      
      if (attempt < SCRAPING_CONFIG.retries) {
        log(COLORS.YELLOW, `Retry dans ${SCRAPING_CONFIG.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, SCRAPING_CONFIG.retryDelay));
      }
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
  
  return { success: false, error: `Échec après ${SCRAPING_CONFIG.retries} tentatives` };
}

// Fonction de scraping Bank Populaire (copie simplifiée)
async function scrapeBankPopulaireLocal(page) {
  log(COLORS.BLUE, 'Extraction des taux Bank Populaire...');
  
  // Attendre que la page soit chargée
  try {
    await page.waitForSelector('table, .currency-table, .exchange-rates', { timeout: 10000 });
  } catch (error) {
    log(COLORS.YELLOW, 'Timeout selector, on continue...');
  }
  
  const rates = await page.evaluate(() => {
    const extractRateFromText = (text) => {
      if (!text) return 0;
      const cleaned = text.replace(/[^\d.,]/g, '').replace(',', '.');
      const rate = parseFloat(cleaned);
      return (isNaN(rate) || rate < 5 || rate > 20) ? 0 : rate;
    };
    
    const findRateInTable = (currency, type) => {
      const currencyPattern = new RegExp(currency, 'i');
      const tables = document.querySelectorAll('table');
      
      for (const table of tables) {
        const rows = table.querySelectorAll('tr');
        for (const row of rows) {
          const cells = row.querySelectorAll('td, th');
          for (let i = 0; i < cells.length; i++) {
            const cellText = cells[i]?.textContent?.trim() || '';
            if (currencyPattern.test(cellText)) {
              const buyIndex = i + 1;
              const sellIndex = i + 2;
              
              if (type === 'buy' && cells[buyIndex]) {
                const rate = extractRateFromText(cells[buyIndex].textContent || '');
                if (rate > 0) return rate;
              } else if (type === 'sell' && cells[sellIndex]) {
                const rate = extractRateFromText(cells[sellIndex].textContent || '');
                if (rate > 0) return rate;
              }
            }
          }
        }
      }
      return 0;
    };
    
    return {
      usdBuy: findRateInTable('USD', 'buy'),
      usdSell: findRateInTable('USD', 'sell'),
      eurBuy: findRateInTable('EUR', 'buy'),
      eurSell: findRateInTable('EUR', 'sell')
    };
  });
  
  log(COLORS.CYAN, 'Taux extraits Bank Populaire:', rates);
  
  if (!rates.usdBuy || !rates.usdSell || !rates.eurBuy || !rates.eurSell) {
    throw new Error(`Taux manquants: USD(${rates.usdBuy}/${rates.usdSell}), EUR(${rates.eurBuy}/${rates.eurSell})`);
  }
  
  return [
    { currency: 'USD', buyRate: rates.usdBuy, sellRate: rates.usdSell },
    { currency: 'EUR', buyRate: rates.eurBuy, sellRate: rates.eurSell }
  ];
}

// Fonction de scraping Attijariwafa (copie simplifiée)
async function scrapeAttijariwafaLocal(page) {
  log(COLORS.BLUE, 'Extraction des taux Attijariwafa...');
  
  try {
    await page.waitForSelector('table, .cours-devise, .exchange-rates', { timeout: 10000 });
  } catch (error) {
    log(COLORS.YELLOW, 'Timeout selector, on continue...');
  }
  
  const rates = await page.evaluate(() => {
    const extractRateFromText = (text) => {
      if (!text) return 0;
      const cleaned = text.replace(/[^\d.,]/g, '').replace(',', '.');
      const rate = parseFloat(cleaned);
      return (isNaN(rate) || rate < 5 || rate > 20) ? 0 : rate;
    };
    
    const findRateByMultipleMethods = (currency, type) => {
      const currencyLower = currency.toLowerCase();
      
      // Chercher dans les tableaux
      const tables = document.querySelectorAll('table');
      for (const table of tables) {
        const rows = table.querySelectorAll('tr');
        for (const row of rows) {
          const cells = row.querySelectorAll('td, th');
          for (let i = 0; i < cells.length; i++) {
            const cellText = cells[i]?.textContent?.trim().toLowerCase() || '';
            if (cellText.includes(currencyLower)) {
              for (let j = i + 1; j < cells.length; j++) {
                const rate = extractRateFromText(cells[j]?.textContent || '');
                if (rate > 0) {
                  if ((type === 'buy' && j === i + 1) || (type === 'sell' && j === i + 2)) {
                    return rate;
                  }
                  if (j === i + 1) return rate;
                }
              }
            }
          }
        }
      }
      return 0;
    };
    
    return {
      usdBuy: findRateByMultipleMethods('USD', 'buy'),
      usdSell: findRateByMultipleMethods('USD', 'sell'),
      eurBuy: findRateByMultipleMethods('EUR', 'buy'),
      eurSell: findRateByMultipleMethods('EUR', 'sell')
    };
  });
  
  log(COLORS.CYAN, 'Taux extraits Attijariwafa:', rates);
  
  if (!rates.usdBuy || !rates.usdSell || !rates.eurBuy || !rates.eurSell) {
    throw new Error(`Taux manquants: USD(${rates.usdBuy}/${rates.usdSell}), EUR(${rates.eurBuy}/${rates.eurSell})`);
  }
  
  return [
    { currency: 'USD', buyRate: rates.usdBuy, sellRate: rates.usdSell },
    { currency: 'EUR', buyRate: rates.eurBuy, sellRate: rates.eurSell }
  ];
}

// Fonction principale
async function main() {
  log(COLORS.BRIGHT, '🧪 Mad Currency Watch - Test Direct des Scrapers');
  log(COLORS.BRIGHT, '===============================================');
  
  log(COLORS.YELLOW, '\n⚠️  ATTENTION: Ce script teste directement les fonctions de scraping');
  log(COLORS.YELLOW, '   Il utilise les mêmes algorithmes que les API Vercel');
  log(COLORS.BLUE, '   Aucune donnée mock - que du scraping réel !');
  
  const tests = [
    {
      name: 'Bank Populaire',
      url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate',
      scraper: scrapeBankPopulaireLocal
    },
    {
      name: 'Attijariwafa Bank',
      url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise',
      scraper: scrapeAttijariwafaLocal
    }
  ];
  
  const results = [];
  
  for (const test of tests) {
    log(COLORS.CYAN, `\n🔄 Test: ${test.name}`);
    const startTime = Date.now();
    
    const result = await scrapePage(test.url, test.scraper, test.name);
    const duration = Date.now() - startTime;
    
    results.push({
      ...test,
      ...result,
      duration
    });
    
    if (result.success) {
      log(COLORS.GREEN, `✅ ${test.name} réussi en ${duration}ms`);
      log(COLORS.BLUE, 'Données extraites:', result.data);
    } else {
      log(COLORS.RED, `❌ ${test.name} échoué après ${duration}ms`);
      log(COLORS.RED, 'Erreur:', result.error);
    }
  }
  
  // Résumé
  log(COLORS.BRIGHT, '\n📊 RÉSUMÉ');
  log(COLORS.BRIGHT, '========');
  
  const successful = results.filter(r => r.success).length;
  const total = results.length;
  
  log(COLORS.GREEN, `✅ Tests réussis: ${successful}/${total}`);
  
  if (successful < total) {
    log(COLORS.RED, `❌ Tests échoués: ${total - successful}/${total}`);
  }
  
  if (successful === total) {
    log(COLORS.GREEN, '\n🎉 Tous les scrapers fonctionnent !');
    log(COLORS.BLUE, '🚀 Vous pouvez maintenant déployer sur Vercel');
  } else {
    log(COLORS.YELLOW, '\n⚠️  Certains scrapers ont échoué');
    log(COLORS.BLUE, '💡 Utilisez `npm run test:real-scraping` pour analyser la structure HTML');
    log(COLORS.BLUE, '🔧 Adaptez les sélecteurs CSS dans api/scrapers/');
  }
  
  console.log('');
}

// Exécuter
main().catch(error => {
  log(COLORS.RED, `❌ Erreur fatale: ${error.message}`);
  process.exit(1);
});
