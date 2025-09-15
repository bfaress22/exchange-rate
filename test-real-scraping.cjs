// Test du scraping réel des banques
const https = require('https');
const http = require('http');

async function testScraping() {
  console.log('🧪 Testing real bank scraping...\n');
  
  const banks = [
    {
      name: 'Bank Populaire',
      url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate'
    },
    {
      name: 'Attijariwafa Bank',
      url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise'
    }
  ];
  
  for (const bank of banks) {
    console.log(`🔄 Testing ${bank.name}...`);
    console.log(`URL: ${bank.url}`);
    
    try {
      // Tester l'API de scraping locale
      const apiUrl = `http://localhost:8080/api/webscraper?url=${encodeURIComponent(bank.url)}`;
      console.log(`API URL: ${apiUrl}`);
      
      const response = await fetch(apiUrl);
      const data = await response.json();
      
      if (data.success) {
        console.log(`✅ Success! Content length: ${data.data.length} characters`);
        console.log(`Timestamp: ${data.timestamp}`);
        
        // Afficher un extrait du HTML
        const preview = data.data.substring(0, 500);
        console.log(`HTML Preview: ${preview}...\n`);
      } else {
        console.log(`❌ Failed: ${data.error}\n`);
      }
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}\n`);
    }
  }
}

// Utiliser fetch si disponible (Node.js 18+)
if (typeof fetch === 'undefined') {
  console.log('❌ fetch is not available. Please use Node.js 18+ or install node-fetch');
  process.exit(1);
}

testScraping().catch(console.error);
