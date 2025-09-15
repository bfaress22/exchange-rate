import { VercelRequest, VercelResponse } from '@vercel/node';
import { createBrowser, log } from './utils/scraping-utils';
import { Browser } from 'puppeteer-core';

interface ScrapingResult {
  data: string;
  success: boolean;
  timestamp: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const startTime = Date.now();
  
  // Gérer les requêtes OPTIONS pour CORS
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  // Seules les requêtes GET sont autorisées
  if (req.method !== 'GET') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(400).json({ 
      error: 'URL parameter is required',
      success: false 
    });
  }

  let browser: Browser | null = null;

  try {
    log('info', `🌐 Generic webscraper starting for: ${url}`);
    
    browser = await createBrowser();
    const page = await browser.newPage();

    // Configurer la page
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    await page.setViewport({ width: 1280, height: 720 });

    // Aller à la page
    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Attendre le chargement
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Extraire le HTML complet
    const htmlContent = await page.content();

    const duration = Date.now() - startTime;
    log('info', `✅ Generic scraping completed in ${duration}ms for ${url}`);

    const result: ScrapingResult = {
      data: htmlContent,
      success: true,
      timestamp: new Date().toISOString()
    };

    // Configurer les headers de réponse
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Scraping-Duration', `${duration}ms`);
    res.setHeader('X-Content-Length', htmlContent.length.toString());

    return res.status(200).json(result);

  } catch (error) {
    const duration = Date.now() - startTime;
    log('error', `❌ Generic scraping failed for ${url}`, error);

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Error-Duration', `${duration}ms`);

    return res.status(500).json({
      error: 'Scraping failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      success: false,
      timestamp: new Date().toISOString(),
      duration: `${duration}ms`
    });

  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
