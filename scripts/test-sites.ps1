# Script PowerShell pour tester l'accessibilité des sites bancaires

Write-Host "🧪 Test d'accessibilité des sites bancaires" -ForegroundColor Cyan
Write-Host "===========================================" -ForegroundColor Cyan

$sites = @(
    @{
        Name = "Bank Populaire"
        Url = "https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate"
    },
    @{
        Name = "Attijariwafa Bank"
        Url = "https://attijarinet.attijariwafa.com/particulier/public/coursdevise"
    }
)

foreach ($site in $sites) {
    Write-Host ""
    Write-Host "🔍 Test: $($site.Name)" -ForegroundColor Yellow
    Write-Host "URL: $($site.Url)" -ForegroundColor Blue
    
    try {
        $response = Invoke-WebRequest -Uri $site.Url -TimeoutSec 10 -UseBasicParsing
        
        Write-Host "✅ Site accessible - Status: $($response.StatusCode)" -ForegroundColor Green
        Write-Host "📊 Taille: $($response.Content.Length) bytes" -ForegroundColor Blue
        
        $hasTable = $response.Content -match "<table"
        $hasUSD = $response.Content -match "USD|Dollar"
        $hasEUR = $response.Content -match "EUR|Euro"
        
        Write-Host "📋 Contient des tables: $(if ($hasTable) { 'Oui' } else { 'Non' })" -ForegroundColor Blue
        Write-Host "💵 Contient USD: $(if ($hasUSD) { 'Oui' } else { 'Non' })" -ForegroundColor Blue
        Write-Host "💶 Contient EUR: $(if ($hasEUR) { 'Oui' } else { 'Non' })" -ForegroundColor Blue
        
    } catch {
        Write-Host "❌ Erreur: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "📝 Prochaines étapes:" -ForegroundColor Cyan
Write-Host "1. Si les sites sont accessibles, déployez: npm run deploy" -ForegroundColor Blue
Write-Host "2. Les scrapers s'adapteront automatiquement" -ForegroundColor Blue
Write-Host "3. Testez l'API: https://your-app.vercel.app/api/exchange-rates" -ForegroundColor Blue
