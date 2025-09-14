#!/usr/bin/env node

/**
 * Script de test RÉEL du scraping
 * Ce script va vraiment aller chercher les données sur les sites bancaires
 */

const puppeteer = require('puppeteer');

// Configuration
const SITES = {
  bankPopulaire: {
    name: 'Bank Populaire',
    url: 'https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate',
  },
  attijariwafa: {
    name: 'Attijariwafa Bank', 
    url: 'https://attijarinet.attijariwafa.com/particulier/public/coursdevise',
  }
};

// Couleurs pour l'affichage
const COLORS = {
  RESET: '\x1b[0m',
  BRIGHT: '\x1b[1m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  MAGENTA: '\x1b[35m',
  CYAN: '\x1b[36m'
};

function log(color, message, data = null) {
  console.log(`${color}${message}${COLORS.RESET}`);
  if (data) {
    console.log(JSON.stringify(data, null, 2));
  }
}

// Fonction pour extraire les taux de change d'une page
async function inspectSite(siteName, url) {
  log(COLORS.CYAN, `\n🔍 Inspection de ${siteName}`);
  log(COLORS.BLUE, `📍 URL: ${url}`);
  
  let browser = null;
  try {
    // Lancer le navigateur
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Aller sur la page
    log(COLORS.YELLOW, '🚀 Chargement de la page...');
    await page.goto(url, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    log(COLORS.GREEN, '✅ Page chargée');
    
    // Attendre un peu pour que le contenu se charge
    await page.waitForTimeout(3000);
    
    // Analyser la structure de la page
    const pageAnalysis = await page.evaluate(() => {
      const analysis = {
        title: document.title,
        tables: [],
        potentialRateElements: [],
        allText: []
      };
      
      // Analyser les tableaux
      const tables = document.querySelectorAll('table');
      tables.forEach((table, index) => {
        const tableData = {
          index,
          id: table.id,
          classes: table.className,
          rowCount: table.querySelectorAll('tr').length,
          colCount: table.querySelectorAll('tr')[0]?.querySelectorAll('td, th').length || 0,
          content: []
        };
        
        // Extraire le contenu du tableau
        const rows = table.querySelectorAll('tr');
        rows.forEach(row => {
          const cells = row.querySelectorAll('td, th');
          const rowData = Array.from(cells).map(cell => cell.textContent?.trim() || '');
          if (rowData.some(cell => cell.length > 0)) {
            tableData.content.push(rowData);
          }
        });
        
        analysis.tables.push(tableData);
      });
      
      // Chercher des éléments qui pourraient contenir des taux
      const ratePatterns = /(\d+[.,]\d+)/g;
      const currencyPatterns = /(USD|EUR|DOLLAR|EURO)/gi;
      
      const allElements = document.querySelectorAll('div, span, td, th, p');
      allElements.forEach(element => {
        const text = element.textContent?.trim() || '';
        
        // Si l'élément contient une devise ET un nombre qui ressemble à un taux
        if (currencyPatterns.test(text) && ratePatterns.test(text)) {
          analysis.potentialRateElements.push({
            tagName: element.tagName,
            className: element.className,
            id: element.id,
            text: text,
            innerHTML: element.innerHTML
          });
        }
      });
      
      // Extraire tout le texte pour analyse
      const bodyText = document.body.textContent || '';
      const lines = bodyText.split('\n').map(line => line.trim()).filter(line => line.length > 0);
      
      // Garder seulement les lignes qui contiennent des devises ou des nombres
      lines.forEach(line => {
        if ((line.includes('USD') || line.includes('EUR') || line.includes('Dollar') || line.includes('Euro')) 
            && /\d+[.,]\d+/.test(line)) {
          analysis.allText.push(line);
        }
      });
      
      return analysis;
    });
    
    // Afficher les résultats
    log(COLORS.BRIGHT, `📊 Analyse de ${siteName}:`);
    log(COLORS.BLUE, `   Titre: ${pageAnalysis.title}`);
    log(COLORS.BLUE, `   Nombre de tableaux: ${pageAnalysis.tables.length}`);
    log(COLORS.BLUE, `   Éléments avec taux potentiels: ${pageAnalysis.potentialRateElements.length}`);
    
    // Afficher les tableaux trouvés
    if (pageAnalysis.tables.length > 0) {
      log(COLORS.YELLOW, '\n📋 Tableaux trouvés:');
      pageAnalysis.tables.forEach(table => {
        log(COLORS.CYAN, `   Table ${table.index}: ${table.rowCount}x${table.colCount} (ID: ${table.id || 'none'}, Classes: ${table.classes || 'none'})`);
        
        // Afficher le contenu du tableau s'il est petit
        if (table.content.length <= 10 && table.content.length > 0) {
          table.content.forEach((row, rowIndex) => {
            log(COLORS.BLUE, `     Ligne ${rowIndex}: ${row.join(' | ')}`);
          });
        }
      });
    }
    
    // Afficher les éléments avec taux potentiels
    if (pageAnalysis.potentialRateElements.length > 0) {
      log(COLORS.YELLOW, '\n💰 Éléments avec taux potentiels:');
      pageAnalysis.potentialRateElements.slice(0, 5).forEach((element, index) => {
        log(COLORS.GREEN, `   ${index + 1}. ${element.tagName} (${element.className || 'no-class'}): ${element.text}`);
      });
    }
    
    // Afficher quelques lignes de texte pertinentes
    if (pageAnalysis.allText.length > 0) {
      log(COLORS.YELLOW, '\n📝 Lignes de texte avec devises:');
      pageAnalysis.allText.slice(0, 10).forEach((line, index) => {
        log(COLORS.MAGENTA, `   ${index + 1}. ${line}`);
      });
    }
    
    return {
      success: true,
      analysis: pageAnalysis
    };
    
  } catch (error) {
    log(COLORS.RED, `❌ Erreur lors de l'inspection de ${siteName}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Fonction principale
async function main() {
  log(COLORS.BRIGHT, '🧪 Mad Currency Watch - Test RÉEL du scraping');
  log(COLORS.BRIGHT, '================================================');
  
  log(COLORS.YELLOW, '\n⚠️  IMPORTANT: Ce script va vraiment visiter les sites bancaires');
  log(COLORS.YELLOW, '   Il va analyser leur structure HTML pour aider à adapter les sélecteurs CSS');
  log(COLORS.BLUE, '   Les données extraites seront affichées pour inspection manuelle');
  
  const results = {};
  
  // Tester chaque site
  for (const [key, site] of Object.entries(SITES)) {
    results[key] = await inspectSite(site.name, site.url);
  }
  
  // Résumé final
  log(COLORS.BRIGHT, '\n📊 RÉSUMÉ DES TESTS');
  log(COLORS.BRIGHT, '==================');
  
  const successful = Object.values(results).filter(r => r.success).length;
  const total = Object.keys(results).length;
  
  if (successful === total) {
    log(COLORS.GREEN, `✅ Tous les sites inspectés avec succès (${successful}/${total})`);
  } else {
    log(COLORS.RED, `❌ Quelques sites ont échoué (${successful}/${total})`);
  }
  
  log(COLORS.BLUE, '\n📝 ÉTAPES SUIVANTES:');
  log(COLORS.BLUE, '1. Examinez la structure HTML affichée ci-dessus');
  log(COLORS.BLUE, '2. Identifiez les sélecteurs CSS corrects pour chaque devise');
  log(COLORS.BLUE, '3. Mettez à jour les scrapers dans api/scrapers/');
  log(COLORS.BLUE, '4. Testez de nouveau avec ce script');
  log(COLORS.BLUE, '5. Déployez sur Vercel quand tout fonctionne');
  
  console.log('');
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  log(COLORS.RED, '❌ Erreur non gérée:', reason);
  process.exit(1);
});

// Exécuter le script
main().catch(error => {
  log(COLORS.RED, `❌ Erreur fatale: ${error.message}`);
  process.exit(1);
});
