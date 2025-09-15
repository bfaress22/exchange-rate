// API simple pour vérifier que Vercel fonctionne
import { VercelRequest, VercelResponse } from '@vercel/node';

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

  try {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');

    return res.status(200).json({
      message: '✅ Exchange rates API is working!',
      note: 'This app now uses direct client-side scraping via /api/webscraper',
      timestamp: new Date().toISOString(),
      architecture: 'Robust scraping with intelligent HTML parsing',
      status: 'deprecated'
    });

  } catch (error) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    return res.status(500).json({
      error: 'API health check failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}
