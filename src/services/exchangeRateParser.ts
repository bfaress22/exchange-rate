// Parser intelligent pour les taux de change - Version client-side

export interface ExchangeRate {
  currency: string;
  buyRate: number;
  sellRate: number;
  change?: number;
  changePercent?: number;
}

export interface BankRates {
  bankName: string;
  rates: ExchangeRate[];
  lastUpdated: string;
}

/**
 * Parse intelligemment les taux de change depuis du HTML
 * Utilise plusieurs méthodes pour s'adapter à différentes structures
 */
export function parseExchangeRates(htmlContent: string, bankName: string): ExchangeRate[] {
  try {
    console.log(`🔍 Parsing exchange rates for ${bankName} from HTML (${htmlContent.length} chars)`);
    
    const rates: ExchangeRate[] = [];
    
    // Méthode 1: Chercher par patterns de texte (plus fiable côté client)
      const textRates = extractFromTextPatterns(htmlContent, bankName);
      rates.push(...textRates);
    
    // Méthode 2: Chercher dans les tableaux avec regex
    if (rates.length < 2) {
      const tableRates = extractFromTablesRegex(htmlContent, bankName);
      rates.push(...tableRates);
    }
    
    // Méthode 3: Chercher par classes CSS avec regex
    if (rates.length < 2) {
      const cssRates = extractFromCSSRegex(htmlContent, bankName);
      rates.push(...cssRates);
    }
    
    // Filtrer les doublons par devise
    const uniqueRates = rates.filter((rate, index, array) => 
      array.findIndex(r => r.currency === rate.currency) === index
    );
    
    console.log(`✅ Extracted ${uniqueRates.length} unique rates for ${bankName}`);
    return uniqueRates;
    
  } catch (error) {
    console.error(`❌ Error parsing exchange rates for ${bankName}:`, error);
    return [];
  }
}

/**
 * Extraction depuis les tableaux HTML avec regex
 */
function extractFromTablesRegex(htmlContent: string, bankName: string): ExchangeRate[] {
  const rates: ExchangeRate[] = [];
  
  try {
    // Pattern pour extraire les tableaux
    const tablePattern = /<table[^>]*>.*?<\/table>/gis;
    const tables = htmlContent.match(tablePattern) || [];
    
    console.log(`Found ${tables.length} tables in ${bankName}`);
    
    for (const table of tables) {
      // Pattern pour extraire les lignes du tableau
      const rowPattern = /<tr[^>]*>.*?<\/tr>/gis;
      const rows = table.match(rowPattern) || [];
      
      for (const row of rows) {
        // Pattern pour extraire les cellules
        const cellPattern = /<t[dh][^>]*>(.*?)<\/t[dh]>/gis;
        const cells = row.match(cellPattern) || [];
        
        if (cells.length >= 3) {
          // Extraire le texte de la première cellule
          const firstCellMatch = cells[0].match(/<t[dh][^>]*>(.*?)<\/t[dh]>/i);
          const firstCellText = firstCellMatch ? firstCellMatch[1].toLowerCase() : '';
          
          let currency = '';
          if (firstCellText.includes('usd') || firstCellText.includes('dollar')) {
            currency = 'USD';
          } else if (firstCellText.includes('eur') || firstCellText.includes('euro')) {
            currency = 'EUR';
          }
          
          if (currency) {
            // Extraire les taux d'achat et de vente
            const rate = extractRateFromCellsRegex(cells, currency);
            if (rate) {
              rates.push(rate);
              console.log(`📊 Found ${currency} rate in table: ${rate.buyRate}/${rate.sellRate}`);
            }
          }
        }
      }
    }
    
  } catch (error) {
    console.error(`Error extracting from tables for ${bankName}:`, error);
  }
  
  return rates;
}

/**
 * Extraction depuis patterns de texte
 */
function extractFromTextPatterns(htmlContent: string, bankName: string): ExchangeRate[] {
  const rates: ExchangeRate[] = [];
  
  try {
    // Parser spécifique pour Bank Populaire
    if (bankName.includes('Populaire')) {
      return extractFromBankPopulaire(htmlContent);
    }
    
    // Parser spécifique pour Attijariwafa
    if (bankName.includes('Attijariwafa')) {
      return extractFromAttijariwafa(htmlContent);
    }
    
    // Patterns génériques pour USD
    const usdPatterns = [
      /USD[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /Dollar[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi,
      /DOLLAR[^\d]*(\d+[.,]\d+)[^\d]*(\d+[.,]\d+)/gi
    ];
    
    // Patterns génériques pour EUR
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

/**
 * Parser spécifique pour Bank Populaire
 */
function extractFromBankPopulaire(htmlContent: string): ExchangeRate[] {
  const rates: ExchangeRate[] = [];
  
  try {
    console.log('🏦 Parsing Bank Populaire specific format...');
    
    // Chercher le premier tableau avec les taux
    const tableMatch = htmlContent.match(/<table[^>]*class="simple_table"[^>]*>.*?<\/table>/gis);
    
    if (tableMatch && tableMatch[0]) {
      const table = tableMatch[0];
      console.log('Found main table, length:', table.length);
      
      // Chercher le tbody pour éviter les en-têtes
      const tbodyMatch = table.match(/<tbody[^>]*>(.*?)<\/tbody>/gis);
      if (tbodyMatch && tbodyMatch[0]) {
        const tbody = tbodyMatch[0];
        console.log('Found tbody, length:', tbody.length);
        
        // Chercher les lignes avec EUR dans le tbody
        const eurRowMatch = tbody.match(/<tr[^>]*>.*?EUR.*?<\/tr>/gis);
        if (eurRowMatch) {
          console.log('Found EUR row in tbody');
          const eurRow = eurRowMatch[0];
          
          // Extraire les cellules de la ligne EUR
          const cells = eurRow.match(/<t[dh][^>]*>(.*?)<\/t[dh]>/gis);
          if (cells && cells.length >= 6) {
            // Cell 1: Cours ACHAT, Cell 5: Cours VENTE
            const buyRate = parseNumber(cells[1].replace(/<[^>]*>/g, '').trim());
            const sellRate = parseNumber(cells[5].replace(/<[^>]*>/g, '').trim());
            
            if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
              rates.push({
                currency: 'EUR',
                buyRate,
                sellRate,
                change: 0,
                changePercent: 0
              });
              console.log(`📊 Found EUR rate: ${buyRate}/${sellRate}`);
            }
          }
        }
        
        // Chercher les lignes avec USD/DOLLAR dans le tbody
        const usdRowMatch = tbody.match(/<tr[^>]*>.*?USD.*?<\/tr>/gis);
        if (usdRowMatch) {
          console.log('Found USD row in tbody');
          const usdRow = usdRowMatch[0];
          
          // Extraire les cellules de la ligne USD
          const cells = usdRow.match(/<t[dh][^>]*>(.*?)<\/t[dh]>/gis);
          if (cells && cells.length >= 26) {
            // Cell 21: Cours ACHAT, Cell 25: Cours VENTE (USD est dans la 3ème section)
            const buyRate = parseNumber(cells[21].replace(/<[^>]*>/g, '').trim());
            const sellRate = parseNumber(cells[25].replace(/<[^>]*>/g, '').trim());
            
            if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
              rates.push({
                currency: 'USD',
                buyRate,
                sellRate,
                change: 0,
                changePercent: 0
              });
              console.log(`📊 Found USD rate: ${buyRate}/${sellRate}`);
            }
          }
        }
      } else {
        // Fallback: chercher dans tout le tableau si pas de tbody
        console.log('No tbody found, searching in entire table');
        
        // Chercher les lignes avec EUR
        const eurRowMatch = table.match(/<tr[^>]*>.*?EUR.*?<\/tr>/gis);
        if (eurRowMatch) {
          console.log('Found EUR row');
          const eurRow = eurRowMatch[0];
          
          // Extraire les nombres de la ligne EUR
          const numbers = eurRow.match(/\d+[.,]\d{2,5}/g);
          if (numbers && numbers.length >= 2) {
            const buyRate = parseNumber(numbers[0]);
            const sellRate = parseNumber(numbers[1]);
            
            if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
              rates.push({
                currency: 'EUR',
                buyRate,
                sellRate,
                change: 0,
                changePercent: 0
              });
              console.log(`📊 Found EUR rate: ${buyRate}/${sellRate}`);
            }
          }
        }
        
        // Chercher les lignes avec USD/DOLLAR
        const usdRowMatch = table.match(/<tr[^>]*>.*?(?:USD|DOLLAR).*?<\/tr>/gis);
        if (usdRowMatch) {
          console.log('Found USD row');
          const usdRow = usdRowMatch[0];
          
          // Extraire les nombres de la ligne USD
          const numbers = usdRow.match(/\d+[.,]\d{2,5}/g);
          if (numbers && numbers.length >= 2) {
            const buyRate = parseNumber(numbers[0]);
            const sellRate = parseNumber(numbers[1]);
            
            if (buyRate > 0 && sellRate > 0 && buyRate < sellRate) {
              rates.push({
                currency: 'USD',
                buyRate,
                sellRate,
                change: 0,
                changePercent: 0
              });
              console.log(`📊 Found USD rate: ${buyRate}/${sellRate}`);
            }
          }
        }
      }
    }
    
  } catch (error) {
    console.error('Error parsing Bank Populaire:', error);
  }
  
  return rates;
}

/**
 * Parser spécifique pour Attijariwafa
 */
function extractFromAttijariwafa(htmlContent: string): ExchangeRate[] {
  const rates: ExchangeRate[] = [];
  
  try {
    console.log('🏦 Parsing Attijariwafa specific format...');
    
    // Chercher des patterns spécifiques à Attijariwafa
    // TODO: Implémenter selon la structure réelle du site
    
  } catch (error) {
    console.error('Error parsing Attijariwafa:', error);
  }
  
  return rates;
}

/**
 * Extraction par classes CSS avec regex
 */
function extractFromCSSRegex(htmlContent: string, bankName: string): ExchangeRate[] {
  const rates: ExchangeRate[] = [];
  
  try {
    // Sélecteurs CSS communs
    const selectors = [
      'currency-rate',
      'exchange-rate',
      'taux-change',
      'devise',
      'data-currency',
      'usd',
      'eur',
      'euro',
      'dollar'
    ];
    
    for (const selector of selectors) {
      // Pattern pour trouver les éléments avec cette classe
      const classPattern = new RegExp(`<[^>]*class="[^"]*${selector}[^"]*"[^>]*>(.*?)</[^>]*>`, 'gis');
      const matches = htmlContent.match(classPattern) || [];
      
      for (const match of matches) {
        // Extraire le texte de l'élément
        const textMatch = match.match(/>([^<]*)</);
        const text = textMatch ? textMatch[1].trim() : '';
        
        if (text) {
        const currency = determineCurrency(text);
        
        if (currency) {
          const rateNumbers = extractNumbers(text);
          
          if (rateNumbers.length >= 2) {
            const buyRate = Math.min(...rateNumbers);
            const sellRate = Math.max(...rateNumbers);
            
            if (buyRate > 5 && sellRate < 20 && buyRate < sellRate) {
              rates.push({
                currency,
                buyRate,
                sellRate,
                change: 0,
                changePercent: 0
              });
              console.log(`📊 Found ${currency} rate in CSS: ${buyRate}/${sellRate}`);
              }
            }
          }
        }
      }
    }
    
  } catch (error) {
    console.error(`Error extracting from CSS for ${bankName}:`, error);
  }
  
  return rates;
}

/**
 * Extrait un taux depuis les cellules d'un tableau avec regex
 */
function extractRateFromCellsRegex(cells: string[], currency: string): ExchangeRate | null {
  try {
    const numbers: number[] = [];
    
    // Chercher tous les nombres dans les cellules
    for (let i = 1; i < cells.length && numbers.length < 4; i++) {
      const cellText = cells[i].replace(/<[^>]*>/g, '').trim(); // Supprimer les balises HTML
      const number = parseNumber(cellText);
      
      if (number > 0) {
        numbers.push(number);
      }
    }
    
    // Filtrer les nombres dans la plage raisonnable pour MAD
    const validNumbers = numbers.filter(n => n >= 5 && n <= 20);
    
    if (validNumbers.length >= 2) {
      // Le taux d'achat est généralement plus bas que le taux de vente
      const sortedNumbers = validNumbers.sort((a, b) => a - b);
      
      return {
        currency,
        buyRate: sortedNumbers[0],
        sellRate: sortedNumbers[1],
        change: 0,
        changePercent: 0
      };
    }
    
  } catch (error) {
    console.error(`Error extracting rate from cells:`, error);
  }
  
  return null;
}

/**
 * Parse intelligemment un nombre avec gestion des séparateurs
 * Optimisé pour les taux de change marocains
 */
function parseNumber(text: string): number {
  if (!text) return 0;
  
  // Nettoyer le texte
  let cleanText = text.replace(/[^\d.,]/g, '');
  
  if (!cleanText) return 0;
  
  // Pour les taux marocains, la virgule est généralement le séparateur décimal
  // Format: 10,282 (dix virgule deux cent quatre-vingt-deux)
  if (cleanText.includes(',') && !cleanText.includes('.')) {
    // Remplacer la virgule par un point pour parseFloat
    cleanText = cleanText.replace(',', '.');
  } else if (cleanText.includes(',') && cleanText.includes('.')) {
    const lastDotIndex = cleanText.lastIndexOf('.');
    const lastCommaIndex = cleanText.lastIndexOf(',');
    
    if (lastDotIndex > lastCommaIndex) {
      // Format: 1,234.56 - virgule est séparateur de milliers
      cleanText = cleanText.replace(/,/g, '');
    } else {
      // Format: 1.234,56 - point est séparateur de milliers
      cleanText = cleanText.replace(/\./g, '').replace(/,([^,]*)$/, '.$1');
    }
  }
  
  const result = parseFloat(cleanText) || 0;
  
  // Validation: les taux MAD doivent être dans une plage raisonnable
  if (result < 5 || result > 20) {
    return 0;
  }
  
  return result;
}

/**
 * Détermine la devise depuis un texte
 */
function determineCurrency(text: string): string {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('usd') || lowerText.includes('dollar')) {
    return 'USD';
  } else if (lowerText.includes('eur') || lowerText.includes('euro')) {
    return 'EUR';
  }
  
  return '';
}

/**
 * Extrait tous les nombres d'un texte
 */
function extractNumbers(text: string): number[] {
  const numbers: number[] = [];
  
  // Pattern pour trouver les nombres
  const numberPattern = /\d+[.,]?\d*/g;
  let match;
  
  while ((match = numberPattern.exec(text)) !== null) {
    const number = parseNumber(match[0]);
    if (number > 0) {
      numbers.push(number);
    }
  }
  
  return numbers;
}
