import { VercelRequest, VercelResponse } from '@vercel/node';
import { scrapeBankPopulaire } from './scrapers/bank-populaire';
import { scrapeAttijariwafa } from './scrapers/attijariwafa';
import { log } from './utils/scraping-utils';

// Endpoint de test pour vérifier les scrapers individuellement
export default async function handler(req: VercelRequest, res: VercelResponse) {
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

  const bank = (req.query.bank as string) || 'all';
  const test = req.query.test === 'true';

  try {
    log('info', `🧪 Testing scrapers for: ${bank}`);

    const results: any = {
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      tests: {},
      summary: {}
    };

    if (bank === 'all' || bank === 'bp') {
      log('info', '🧪 Testing Bank Populaire scraper...');
      const startTime = Date.now();
      
      try {
        const bpRates = await scrapeBankPopulaire();
        const duration = Date.now() - startTime;
        
        results.tests.bankPopulaire = {
          success: true,
          duration: `${duration}ms`,
          ratesCount: bpRates.length,
          rates: bpRates,
          validation: {
            hasUSD: bpRates.some(r => r.currency === 'USD'),
            hasEUR: bpRates.some(r => r.currency === 'EUR'),
            allRatesValid: bpRates.every(r => r.buyRate > 0 && r.sellRate > 0),
            buyLessThanSell: bpRates.every(r => r.buyRate < r.sellRate)
          }
        };
      } catch (error) {
        results.tests.bankPopulaire = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    }

    if (bank === 'all' || bank === 'att') {
      log('info', '🧪 Testing Attijariwafa scraper...');
      const startTime = Date.now();
      
      try {
        const attRates = await scrapeAttijariwafa();
        const duration = Date.now() - startTime;
        
        results.tests.attijariwafa = {
          success: true,
          duration: `${duration}ms`,
          ratesCount: attRates.length,
          rates: attRates,
          validation: {
            hasUSD: attRates.some(r => r.currency === 'USD'),
            hasEUR: attRates.some(r => r.currency === 'EUR'),
            allRatesValid: attRates.every(r => r.buyRate > 0 && r.sellRate > 0),
            buyLessThanSell: attRates.every(r => r.buyRate < r.sellRate)
          }
        };
      } catch (error) {
        results.tests.attijariwafa = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
    }

    // Calculer le résumé
    const tests = Object.values(results.tests);
    results.summary = {
      total: tests.length,
      successful: tests.filter((t: any) => t.success).length,
      failed: tests.filter((t: any) => !t.success).length,
      overallSuccess: tests.every((t: any) => t.success)
    };

    log('info', '✅ Scraper testing completed', results.summary);

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    
    return res.status(200).json(results);

  } catch (error) {
    log('error', '❌ Scraper testing failed', error);
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    return res.status(500).json({
      error: 'Testing failed', 
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}
