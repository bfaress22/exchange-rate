import puppeteer from 'puppeteer-core';
// @ts-ignore - Module dynamique pour Vercel
import chromium from '@sparticuz/chromium';

// Configuration globale
export const SCRAPING_CONFIG = {
  timeout: 30000,
  waitTime: 2000,
  retries: 3,
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};

// Types
export interface ScrapingResult {
  success: boolean;
  data?: any;
  error?: string;
}

// Configuration du navigateur optimisée pour Vercel
export async function createBrowser() {
  const isDev = process.env.NODE_ENV === 'development';
  
  if (isDev) {
    // Développement local
    return puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });
  } else {
    // Production Vercel
    return puppeteer.launch({
      args: [
        ...chromium.args,
        '--hide-scrollbars',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox'
      ],
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });
  }
}

// Fonction générique de scraping avec retry
export async function scrapeWithRetry<T>(
  url: string,
  scrapeFunction: (page: any) => Promise<T>,
  bankName: string,
  retries: number = SCRAPING_CONFIG.retries
): Promise<ScrapingResult> {
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    const browser = await createBrowser();
    const page = await browser.newPage();
    
    try {
      console.log(`🔄 Attempt ${attempt}/${retries} for ${bankName}`);
      
      // Configuration de la page
      await page.setUserAgent(SCRAPING_CONFIG.userAgent);
      await page.setViewport({ width: 1920, height: 1080 });
      
      // Navigation vers la page
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: SCRAPING_CONFIG.timeout
      });
      
      // Attendre le chargement
      await new Promise(resolve => setTimeout(resolve, SCRAPING_CONFIG.waitTime));
      
      // Exécuter la fonction de scraping
      const data = await scrapeFunction(page);
      
      console.log(`✅ ${bankName} scraping successful on attempt ${attempt}`);
      
      await browser.close();
      return { success: true, data };
      
    } catch (error) {
      console.error(`❌ ${bankName} scraping failed on attempt ${attempt}:`, error);
      
      await browser.close();
      
      if (attempt === retries) {
        return {
          success: false,
          error: `Failed after ${retries} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
      }
      
      // Attendre avant le prochain essai
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
  
  return { success: false, error: 'Max retries exceeded' };
}

// Fonction d'extraction de taux avec validation
export function extractRate(
  element: Element | null,
  fallbackValue: number = 0
): number {
  if (!element) return fallbackValue;
  
  const text = element.textContent?.trim() || '';
  
  // Nettoyer le texte et extraire le nombre
  const cleanText = text
    .replace(/[^\d.,\-]/g, '')
    .replace(',', '.')
    .trim();
  
  const rate = parseFloat(cleanText);
  
  // Validation basique
  if (isNaN(rate) || rate <= 0 || rate > 50) {
    console.warn(`⚠️ Invalid rate extracted: "${text}" -> ${rate}, using fallback: ${fallbackValue}`);
    return fallbackValue;
  }
  
  return rate;
}

// Fonction pour extraire plusieurs taux d'une page
export function extractMultipleRates(
  page: any,
  selectors: { [key: string]: string },
  fallbacks: { [key: string]: number }
): Promise<{ [key: string]: number }> {
  
  return page.evaluate((selectors: any, fallbacks: any, extractRateString: string) => {
    // Redéfinir extractRate dans le contexte de la page
    const extractRate = new Function('element', 'fallbackValue', extractRateString);
    
    const results: { [key: string]: number } = {};
    
    for (const [key, selector] of Object.entries(selectors)) {
      try {
        const element = document.querySelector(selector as string);
        results[key] = extractRate(element, fallbacks[key] || 0);
      } catch (error) {
        console.warn(`Failed to extract ${key}:`, error);
        results[key] = fallbacks[key] || 0;
      }
    }
    
    return results;
  }, selectors, fallbacks, extractRate.toString());
}

// Validation des données de taux
export function validateExchangeRates(rates: any[]): boolean {
  if (!Array.isArray(rates) || rates.length === 0) {
    return false;
  }
  
  return rates.every(rate => 
    rate &&
    typeof rate.currency === 'string' &&
    typeof rate.buyRate === 'number' &&
    typeof rate.sellRate === 'number' &&
    rate.buyRate > 0 &&
    rate.sellRate > 0 &&
    rate.buyRate < rate.sellRate // Le taux de vente doit être supérieur au taux d'achat
  );
}

// Logger optimisé pour Vercel
export function log(level: 'info' | 'warn' | 'error', message: string, data?: any) {
  const timestamp = new Date().toISOString();
  const logData = data ? JSON.stringify(data, null, 2) : '';
  
  switch (level) {
    case 'info':
      console.log(`[${timestamp}] ℹ️ ${message}`, logData);
      break;
    case 'warn':
      console.warn(`[${timestamp}] ⚠️ ${message}`, logData);
      break;
    case 'error':
      console.error(`[${timestamp}] ❌ ${message}`, logData);
      break;
  }
}
