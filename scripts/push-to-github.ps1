# Script PowerShell pour pousser le projet vers GitHub
Write-Host "🚀 Pushing Mad Currency Watch to GitHub..." -ForegroundColor Cyan

# Ajouter tous les fichiers
Write-Host "📁 Adding all files..." -ForegroundColor Yellow
git add .

# Créer le commit initial
Write-Host "💾 Creating initial commit..." -ForegroundColor Yellow
git commit -m "🚀 Initial commit: Mad Currency Watch - Real-time exchange rates scraper

✨ Features:
- Real-time scraping of Bank Populaire & Attijariwafa Bank  
- Puppeteer + Vercel Edge Functions integration
- No mock data - 100% authentic rates
- Modern React UI with shadcn/ui
- Adaptive scraping algorithms
- Strict data validation

🔧 Tech Stack:
- Frontend: React 18, TypeScript, Vite, Tailwind CSS
- Backend: Vercel Functions, Puppeteer, @sparticuz/chromium
- Deployment: Vercel"

# Pousser vers GitHub
Write-Host "🌐 Pushing to GitHub..." -ForegroundColor Yellow
git push -u origin main

Write-Host "✅ Project successfully pushed to GitHub!" -ForegroundColor Green
Write-Host "🔗 Repository: https://github.com/bfaress22/exchange-rate.git" -ForegroundColor Blue
