// Serveur de développement local pour l'API de scraping
const express = require('express');
const puppeteer = require('puppeteer');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Fonction pour créer un navigateur
async function createBrowser() {
  return await puppeteer.launch({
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
}

// Route de scraping
app.get('/api/webscraper', async (req, res) => {
  const startTime = Date.now();
  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ 
      error: 'URL parameter is required',
      success: false 
    });
  }

  let browser = null;

  try {
    console.log(`🌐 Scraping: ${url}`);
    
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
    console.log(`✅ Scraping completed in ${duration}ms for ${url}`);

    const result = {
      data: htmlContent,
      success: true,
      timestamp: new Date().toISOString()
    };

    // Configurer les headers de réponse
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('X-Scraping-Duration', `${duration}ms`);
    res.setHeader('X-Content-Length', htmlContent.length.toString());

    return res.status(200).json(result);

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ Scraping failed for ${url}:`, error);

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
});

// Route de santé
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
  console.log(`📡 Scraping endpoint: http://localhost:${PORT}/api/webscraper`);
});
