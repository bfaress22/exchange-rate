// API de santé pour vérifier que les fonctions Vercel fonctionnent
import { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Gérer les requêtes OPTIONS pour CORS
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  try {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');

    const healthData = {
      status: 'healthy',
      message: '✅ Mad Currency Watch API is operational',
      timestamp: new Date().toISOString(),
      apis: {
        webscraper: '/api/webscraper?url=https://example.com',
        exchangeRates: '/api/exchange-rates (deprecated)',
        health: '/api/health'
      },
      architecture: {
        frontend: 'React 18 + TypeScript + Vite',
        backend: 'Vercel Edge Functions + Puppeteer',
        scraping: 'Intelligent HTML parsing with fallbacks',
        deployment: 'Vercel'
      },
      features: [
        'Real-time bank scraping',
        'Intelligent rate parsing',
        'Multiple extraction methods',
        'No mock data - 100% authentic',
        'Robust error handling'
      ]
    };

    return res.status(200).json(healthData);

  } catch (error) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    return res.status(500).json({
      status: 'unhealthy',
      error: 'Health check failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}
