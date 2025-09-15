#!/usr/bin/env node

/**
 * Script pour tester la nouvelle architecture robuste
 * Inspirée du code qui fonctionne
 */

const https = require('https');
const http = require('http');

const COLORS = {
  RESET: '\x1b[0m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  CYAN: '\x1b[36m',
  MAGENTA: '\x1b[35m'
};

function log(color, message) {
  console.log(`${color}${message}${COLORS.RESET}`);
}

// Configuration
const isDev = process.env.NODE_ENV === 'development';
const BASE_URL = isDev ? 'http://localhost:8080' : 'https://your-app.vercel.app';

const BANKS = [
  {
    name: 'Bank Populaire',
    url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate'
  },
  {
    name: 'Attijariwafa Bank',
    url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise'
  }
];

async function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const client = urlObj.protocol === 'https:' ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      timeout: 20000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
        ...options.headers
      },
      ...options
    };

    const req = client.request(requestOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const jsonData = res.headers['content-type']?.includes('application/json') 
            ? JSON.parse(data) 
            : { data, contentType: res.headers['content-type'] };
          
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: jsonData,
            headers: res.headers,
            rawData: data
          });
        } catch (error) {
          resolve({
            success: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            data: null,
            headers: res.headers,
            rawData: data,
            parseError: error.message
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

async function testLocalDev() {
  log(COLORS.CYAN, '\n🏠 Testing Local Development Environment...');
  
  try {
    const response = await makeRequest('http://localhost:8080');
    
    if (response.success) {
      log(COLORS.GREEN, `✅ Local dev server: ${response.status}`);
      log(COLORS.BLUE, `   Frontend accessible at http://localhost:8080`);
      return true;
    } else {
      log(COLORS.RED, `❌ Local dev server failed: ${response.status}`);
      return false;
    }
  } catch (error) {
    log(COLORS.YELLOW, `⚠️ Local dev server not running: ${error.message}`);
    log(COLORS.BLUE, `   This is normal if not in development mode`);
    return false;
  }
}

async function testBankSites() {
  log(COLORS.CYAN, '\n🏦 Testing Bank Site Accessibility...');
  
  const results = [];
  
  for (const bank of BANKS) {
    log(COLORS.YELLOW, `\n🔍 Testing ${bank.name} site accessibility...`);
    
    try {
      const response = await makeRequest(bank.url);
      
      if (response.success) {
        const hasUSD = response.rawData.toLowerCase().includes('usd') || response.rawData.toLowerCase().includes('dollar');
        const hasEUR = response.rawData.toLowerCase().includes('eur') || response.rawData.toLowerCase().includes('euro');
        const hasTable = response.rawData.includes('<table');
        
        log(COLORS.GREEN, `✅ ${bank.name} accessible: ${response.status}`);
        log(COLORS.BLUE, `   Size: ${response.rawData.length} bytes`);
        log(COLORS.BLUE, `   USD content: ${hasUSD ? 'Yes' : 'No'}`);
        log(COLORS.BLUE, `   EUR content: ${hasEUR ? 'Yes' : 'No'}`);
        log(COLORS.BLUE, `   Tables: ${hasTable ? 'Yes' : 'No'}`);
        
        results.push({
          bank: bank.name,
          success: true,
          hasData: hasUSD && hasEUR,
          size: response.rawData.length
        });
      } else {
        log(COLORS.RED, `❌ ${bank.name} inaccessible: ${response.status}`);
        results.push({
          bank: bank.name,
          success: false,
          hasData: false,
          size: 0
        });
      }
    } catch (error) {
      log(COLORS.RED, `❌ ${bank.name} error: ${error.message}`);
      results.push({
        bank: bank.name,
        success: false,
        hasData: false,
        size: 0,
        error: error.message
      });
    }
  }
  
  return results;
}

async function main() {
  log(COLORS.MAGENTA, '🧪 Mad Currency Watch - New Architecture Test');
  log(COLORS.MAGENTA, '============================================');
  
  log(COLORS.BLUE, `🌐 Environment: ${isDev ? 'Development' : 'Production'}`);
  log(COLORS.BLUE, `🔗 Base URL: ${BASE_URL}`);
  
  const results = {
    localDev: false,
    banksAccessible: 0,
    totalBanks: BANKS.length
  };
  
  // Test 1: Local development
  results.localDev = await testLocalDev();
  
  // Test 2: Bank sites accessibility
  const bankResults = await testBankSites();
  results.banksAccessible = bankResults.filter(r => r.success && r.hasData).length;
  
  // Résumé final
  log(COLORS.MAGENTA, '\n📊 TEST SUMMARY');
  log(COLORS.MAGENTA, '===============');
  
  log(COLORS.BLUE, `🏠 Local Dev: ${results.localDev ? '✅ Running' : '⚠️ Not accessible'}`);
  log(COLORS.BLUE, `🌐 Bank Sites: ${results.banksAccessible}/${results.totalBanks} accessible with data`);
  
  if (results.banksAccessible === results.totalBanks) {
    log(COLORS.GREEN, '\n🎉 BANK SITES FULLY ACCESSIBLE!');
    log(COLORS.GREEN, '✅ Ready for scraping implementation');
    
    if (results.localDev) {
      log(COLORS.GREEN, '🚀 Local development environment ready');
      log(COLORS.BLUE, '📝 Next: Test the frontend at http://localhost:8080');
    } else {
      log(COLORS.BLUE, '📝 Next: Deploy to Vercel to test scraping APIs');
    }
  } else {
    log(COLORS.YELLOW, '\n⚠️ SOME BANK SITES HAVE ISSUES');
    
    if (results.banksAccessible === 0) {
      log(COLORS.RED, '❌ No bank sites accessible - check internet connection');
    } else {
      log(COLORS.YELLOW, `⚠️ ${results.totalBanks - results.banksAccessible} bank sites inaccessible or missing data`);
    }
  }
  
  log(COLORS.CYAN, '\n📝 Next Steps:');
  
  if (results.banksAccessible > 0) {
    log(COLORS.BLUE, '1. Deploy to Vercel: npm run deploy');
    log(COLORS.BLUE, '2. Test scraping APIs after deployment');
    log(COLORS.BLUE, '3. Verify real exchange rates in the frontend');
  } else {
    log(COLORS.BLUE, '1. Check internet connection');
    log(COLORS.BLUE, '2. Verify bank URLs are still valid');
    log(COLORS.BLUE, '3. Try again after resolving connectivity issues');
  }
  
  log(COLORS.CYAN, '\n🏗️ Architecture Summary:');
  log(COLORS.BLUE, '• Generic webscraper API (/api/webscraper)');
  log(COLORS.BLUE, '• Intelligent HTML parser with fallbacks');
  log(COLORS.BLUE, '• Client-side orchestration');
  log(COLORS.BLUE, '• No mock data - 100% real scraping');
  
  console.log('');
}

main().catch(error => {
  log(COLORS.RED, `❌ Fatal error: ${error.message}`);
  process.exit(1);
});
