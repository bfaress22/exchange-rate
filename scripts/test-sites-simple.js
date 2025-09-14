const https = require('https');
const http = require('http');

const COLORS = {
  RESET: '\x1b[0m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  CYAN: '\x1b[36m'
};

function log(color, message) {
  console.log(`${color}${message}${COLORS.RESET}`);
}

const sites = [
  {
    name: 'Bank Populaire',
    url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate'
  },
  {
    name: 'Attijariwafa Bank',
    url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise'
  }
];

async function testSite(site) {
  return new Promise((resolve) => {
    const url = new URL(site.url);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      method: 'GET',
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    };

    const client = url.protocol === 'https:' ? https : http;
    
    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          success: true,
          status: res.statusCode,
          size: data.length,
          hasTable: data.includes('<table'),
          hasUSD: data.includes('USD') || data.includes('Dollar'),
          hasEUR: data.includes('EUR') || data.includes('Euro'),
          contentPreview: data.substring(0, 500)
        });
      });
    });

    req.on('error', (error) => {
      resolve({
        success: false,
        error: error.message
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        success: false,
        error: 'Timeout'
      });
    });

    req.end();
  });
}

async function main() {
  log(COLORS.CYAN, '🧪 Test simple des sites bancaires');
  log(COLORS.CYAN, '=====================================');

  for (const site of sites) {
    log(COLORS.YELLOW, `\n🔍 Test: ${site.name}`);
    log(COLORS.BLUE, `URL: ${site.url}`);
    
    const result = await testSite(site);
    
    if (result.success) {
      log(COLORS.GREEN, `✅ Site accessible - Status: ${result.status}`);
      log(COLORS.BLUE, `📊 Taille: ${result.size} bytes`);
      log(COLORS.BLUE, `📋 Contient des tables: ${result.hasTable ? 'Oui' : 'Non'}`);
      log(COLORS.BLUE, `💵 Contient USD: ${result.hasUSD ? 'Oui' : 'Non'}`);
      log(COLORS.BLUE, `💶 Contient EUR: ${result.hasEUR ? 'Oui' : 'Non'}`);
    } else {
      log(COLORS.RED, `❌ Erreur: ${result.error}`);
    }
  }

  log(COLORS.CYAN, '\n📝 Prochaines étapes:');
  log(COLORS.BLUE, '1. Si les sites sont accessibles, déployez sur Vercel');
  log(COLORS.BLUE, '2. Les scrapers s\'adapteront automatiquement');
  log(COLORS.BLUE, '3. Testez l\'API déployée: https://your-app.vercel.app/api/exchange-rates');
}

main().catch(console.error);
