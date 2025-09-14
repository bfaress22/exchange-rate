import { VercelRequest, VercelResponse } from '@vercel/node';
import { scrapeBankPopulaire } from './scrapers/bank-populaire';
import { scrapeAttijariwafa } from './scrapers/attijariwafa';
import { log } from './utils/scraping-utils';

// Types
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

  try {
    log('info', '🚀 Starting exchange rates scraping API');
    
    // Paralléliser les scraping pour optimiser les performances
    const [bankPopulaireRates, attijariwafaRates] = await Promise.all([
      scrapeBankPopulaire(),
      scrapeAttijariwafa()
    ]);

    // Validation stricte : tous les scrapers doivent retourner des données
    if (!bankPopulaireRates || bankPopulaireRates.length === 0) {
      throw new Error('Bank Populaire n\'a retourné aucun taux de change');
    }
    
    if (!attijariwafaRates || attijariwafaRates.length === 0) {
      throw new Error('Attijariwafa Bank n\'a retourné aucun taux de change');
    }

    const result: BankRates[] = [
      {
        bankName: 'Bank Populaire',
        rates: bankPopulaireRates,
        lastUpdated: new Date().toLocaleString('fr-FR')
      },
      {
        bankName: 'Attijariwafa Bank',
        rates: attijariwafaRates,
        lastUpdated: new Date().toLocaleString('fr-FR')
      }
    ];

    const duration = Date.now() - startTime;
    log('info', `✅ Scraping completed successfully in ${duration}ms`, { 
      banksCount: result.length,
      totalRates: result.reduce((acc, bank) => acc + bank.rates.length, 0)
    });

    // Configurer les headers de réponse
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600'); // Cache 5min
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('X-Scraping-Duration', `${duration}ms`);
    res.setHeader('X-Banks-Count', result.length.toString());

    return res.status(200).json(result);

  } catch (error) {
    const duration = Date.now() - startTime;
    log('error', '❌ Global scraping error', { error: error instanceof Error ? error.message : 'Unknown error', duration });
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Error-Duration', `${duration}ms`);
    
    return res.status(500).json({
      error: 'Failed to fetch exchange rates', 
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
      duration: `${duration}ms`
    });
  }
}
