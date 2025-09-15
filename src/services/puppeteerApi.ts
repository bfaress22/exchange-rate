// Service API pour le scraping Puppeteer - Inspiré du code qui fonctionne

interface ScrapingResult {
  data: string;
  success: boolean;
  timestamp: string;
}

// Configuration pour les différents environnements
const isDev = process.env.NODE_ENV === 'development';
const SCRAPING_SERVER_URL = isDev ? 'http://localhost:3001' : window.location.origin; // En production, utilise l'origine actuelle

/**
 * Scrape une URL via le serveur Puppeteer Vercel
 */
export async function scrapePage(url: string): Promise<ScrapingResult> {
  try {
    console.log(`🕷️ Trying to scrape via Vercel Puppeteer: ${url}`);
    
    const apiUrl = `${SCRAPING_SERVER_URL}/api/webscraper?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(apiUrl, {
      timeout: 20000 // 20 secondes timeout optimisé 
    } as any);
    
    if (!response.ok) {
      throw new Error(`Server error: ${response.status} - ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(`Scraping failed: ${data.error || 'Unknown error'}`);
    }
    
    console.log(`✅ Successfully scraped via Puppeteer ${url}: ${data.data.length} characters`);
    
    return data;
    
  } catch (error) {
    console.error(`❌ Puppeteer scraping failed for ${url}:`, error);
    throw new Error(`Scraping failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Scrape spécialement une banque avec URL spécifique
 */
export async function scrapeBankPage(bankName: string, url: string): Promise<ScrapingResult> {
  try {
    console.log(`🏦 Scraping ${bankName} exchange rates...`);
    
    const data = await scrapePage(url);
    
    console.log(`✅ Successfully scraped ${bankName}: ${data.data.length} characters`);
    return data;
    
  } catch (error) {
    console.error(`❌ ${bankName} scraping failed:`, error);
    throw new Error(`Failed to scrape ${bankName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
