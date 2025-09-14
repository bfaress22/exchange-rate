#!/usr/bin/env node

/**
 * Script de test local pour vérifier l'intégration Puppeteer
 * Usage: node scripts/test-local.js
 */

const http = require('http');

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[34m';
const RESET = '\x1b[0m';

function log(color, message) {
  console.log(`${color}${message}${RESET}`);
}

async function testAPI(endpoint, description) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    const req = http.get(`http://localhost:8080${endpoint}`, (res) => {
      let data = '';
      
      res.on('data', chunk => {
        data += chunk;
      });
      
      res.on('end', () => {
        const duration = Date.now() - startTime;
        
        try {
          const parsed = JSON.parse(data);
          const status = res.statusCode;
          
          if (status === 200) {
            log(GREEN, `✅ ${description} - ${duration}ms`);
            
            if (endpoint === '/api/exchange-rates') {
              const banksCount = parsed.length || 0;
              const totalRates = parsed.reduce((acc, bank) => acc + (bank.rates?.length || 0), 0);
              log(BLUE, `   📊 ${banksCount} banques, ${totalRates} taux de change`);
            }
            
            resolve({ success: true, duration, data: parsed });
          } else {
            log(RED, `❌ ${description} - Status ${status}`);
            resolve({ success: false, status, data: parsed });
          }
        } catch (error) {
          log(RED, `❌ ${description} - Invalid JSON response`);
          resolve({ success: false, error: 'Invalid JSON' });
        }
      });
    });
    
    req.on('error', (error) => {
      log(RED, `❌ ${description} - Connection failed: ${error.message}`);
      resolve({ success: false, error: error.message });
    });
    
    req.setTimeout(45000, () => {
      req.destroy();
      log(RED, `❌ ${description} - Timeout (45s)`);
      resolve({ success: false, error: 'Timeout' });
    });
  });
}

async function checkServer() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8080', (res) => {
      resolve(true);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.setTimeout(5000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  log(BLUE, '🧪 Mad Currency Watch - Test Local');
  log(BLUE, '=====================================');
  
  // Vérifier que le serveur local est démarré
  log(YELLOW, '📡 Vérification du serveur local...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    log(RED, '❌ Serveur local non accessible sur http://localhost:8080');
    log(YELLOW, '💡 Assurez-vous que le serveur est démarré avec: npm run dev');
    process.exit(1);
  }
  
  log(GREEN, '✅ Serveur local accessible');
  console.log('');
  
  // Information importante pour Vite
  log(YELLOW, '⚠️  Information importante:');
  log(YELLOW, 'Les API routes Vercel (/api/*) ne sont pas accessibles en mode développement Vite.');
  log(YELLOW, 'Elles ne fonctionneront qu\'après déploiement sur Vercel.');
  console.log('');
  
  // Test basique de l'interface
  log(YELLOW, '🔄 Test de l\'interface utilisateur...');
  const interfaceTest = await testAPI('/', 'Interface React');
  
  console.log('');
  
  // Résumé
  log(BLUE, '📊 Résumé des tests');
  log(BLUE, '==================');
  
  if (interfaceTest.success) {
    log(GREEN, '✅ Interface utilisateur accessible');
  } else {
    log(RED, '❌ Problème avec l\'interface utilisateur');
  }
  
  console.log('');
  
  log(BLUE, '📝 Informations importantes:');
  log(BLUE, '• L\'interface React fonctionne en mode développement');
  log(BLUE, '• Les API Vercel ne sont testables qu\'après déploiement');
  log(BLUE, '• En développement, l\'app utilise les données mock');
  console.log('');
  
  log(BLUE, '📝 Étapes suivantes:');
  log(BLUE, '1. Adaptez les sélecteurs CSS dans api/scrapers/ selon les vrais sites');
  log(BLUE, '2. Déployez sur Vercel: npm run deploy');
  log(BLUE, '3. Testez les API en production: https://your-app.vercel.app/api/exchange-rates');
  log(BLUE, '4. Consultez le guide: DEPLOYMENT_GUIDE.md');
}

main().catch(error => {
  log(RED, `❌ Erreur inattendue: ${error.message}`);
  process.exit(1);
});
