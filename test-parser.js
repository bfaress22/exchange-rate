// Test simple du parser de taux de change
const fs = require('fs');

// Simuler les fonctions du parser
function parseNumber(text) {
  if (!text) return 0;
  
  let cleanText = text.replace(/[^\d.,]/g, '');
  
  if (!cleanText) return 0;
  
  if (cleanText.includes(',') && cleanText.includes('.')) {
    const lastDotIndex = cleanText.lastIndexOf('.');
    const lastCommaIndex = cleanText.lastIndexOf(',');
    
    if (lastDotIndex > lastCommaIndex) {
      cleanText = cleanText.replace(/,/g, '');
    } else {
      cleanText = cleanText.replace(/\./g, '').replace(/,([^,]*)$/, '.$1');
    }
  } else if (cleanText.includes(',') && !cleanText.includes('.')) {
    const parts = cleanText.split(',');
    if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3) {
      cleanText = cleanText.replace(/,/g, '');
    } else if (parts.length === 2 && parts[1].length <= 4) {
      cleanText = cleanText.replace(',', '.');
    } else {
      cleanText = cleanText.replace(/,/g, '');
    }
  }
  
  const result = parseFloat(cleanText) || 0;
  
  if (result < 5 || result > 20) {
    return 0;
  }
  
  return result;
}

function extractFromTextPatterns(htmlContent, bankName) {
  const rates = [];
  
  try {
    // Patterns pour USD
    const usdPatterns = [
      /USD[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /Dollar[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /DOLLAR[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi
    ];
    
    // Patterns pour EUR
    const eurPatterns = [
      /EUR[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /Euro[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /EURO[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi
    ];
    
    // Chercher USD
    for (const pattern of usdPatterns) {
      const match = pattern.exec(htmlContent);
      if (match) {
        const buyRate = parseNumber(match[1]);
        const sellRate = parseNumber(match[2]);
        
        if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
          rates.push({
            currency: 'USD',
            buyRate,
            sellRate,
            change: 0,
            changePercent: 0
          });
          console.log(`📊 Found USD rate in text: ${buyRate}/${sellRate}`);
          break;
        }
      }
    }
    
    // Chercher EUR
    for (const pattern of eurPatterns) {
      const match = pattern.exec(htmlContent);
      if (match) {
        const buyRate = parseNumber(match[1]);
        const sellRate = parseNumber(match[2]);
        
        if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
          rates.push({
            currency: 'EUR',
            buyRate,
            sellRate,
            change: 0,
            changePercent: 0
          });
          console.log(`📊 Found EUR rate in text: ${buyRate}/${sellRate}`);
          break;
        }
      }
    }
    
  } catch (error) {
    console.error(`Error extracting from text patterns for ${bankName}:`, error);
  }
  
  return rates;
}

// Lire le fichier de test
const htmlContent = fs.readFileSync('test-parser.html', 'utf8');

console.log('🧪 Testing exchange rate parser...');
console.log('HTML content length:', htmlContent.length);

// Tester l'extraction
const rates = extractFromTextPatterns(htmlContent, 'Test Bank');

console.log('\n✅ Results:');
console.log('Found rates:', rates.length);
rates.forEach(rate => {
  console.log(`- ${rate.currency}: ${rate.buyRate} / ${rate.sellRate}`);
});

if (rates.length === 0) {
  console.log('\n❌ No rates found. Let\'s try a different approach...');
  
  // Essayer de trouver les nombres directement
  const numberPattern = /\d+[.,]\d+/g;
  const numbers = htmlContent.match(numberPattern) || [];
  console.log('Numbers found:', numbers);
  
  numbers.forEach(num => {
    const parsed = parseNumber(num);
    console.log(`"${num}" -> ${parsed}`);
  });
}
