# 🚀 Guide de Déploiement Vercel avec Puppeteer

## 📋 Prérequis

1. **Compte Vercel** : [vercel.com](https://vercel.com)
2. **Node.js 18+** installé localement
3. **Git** configuré avec votre repository

## 🛠️ Configuration Locale

### 1. Installation des dépendances

```bash
cd mad-currency-watch
npm install
```

### 2. Test local de l'API

```bash
# Démarrer le serveur de développement
npm run dev

# Tester l'API (dans un autre terminal)
curl http://localhost:8080/api/exchange-rates
```

## 🔧 Adaptation des Sélecteurs

⚠️ **IMPORTANT** : Vous devez adapter les sélecteurs CSS selon la structure HTML réelle des sites bancaires.

### Étapes pour obtenir les vrais sélecteurs :

1. **Visitez les sites bancaires** :
   - Bank Populaire : https://bpnet.gbp.ma/Public/FinaServices/ExchangeRate
   - Attijariwafa : https://attijarinet.attijariwafa.com/particulier/public/coursdevise

2. **Inspectez le HTML** (F12 → Elements) :
   - Trouvez les éléments contenant les taux USD/EUR
   - Notez les sélecteurs CSS (`class`, `id`, structure du tableau)

3. **Mettez à jour les sélecteurs** dans :
   - `api/scrapers/bank-populaire.ts`
   - `api/scrapers/attijariwafa.ts`

### Exemple de sélecteurs à adapter :

```typescript
// Dans bank-populaire.ts
const BANK_POPULAIRE_CONFIG = {
  selectors: {
    // 🔄 Remplacez ces sélecteurs par les vrais
    usdBuy: 'table tr:contains("USD") td:nth-child(2)',
    usdSell: 'table tr:contains("USD") td:nth-child(3)',
    eurBuy: 'table tr:contains("EUR") td:nth-child(2)',
    eurSell: 'table tr:contains("EUR") td:nth-child(3)',
  }
};
```

## 🌐 Déploiement sur Vercel

### Méthode 1 : Via le CLI Vercel

```bash
# Installer le CLI Vercel
npm i -g vercel

# Se connecter à Vercel
vercel login

# Déployer le projet
vercel

# Suivre les instructions :
# ? Set up and deploy "mad-currency-watch"? [Y/n] Y
# ? Which scope do you want to deploy to? Your-Username
# ? Link to existing project? [y/N] N
# ? What's your project's name? mad-currency-watch
# ? In which directory is your code located? ./
```

### Méthode 2 : Via GitHub Integration

1. **Pushez votre code sur GitHub**
2. **Connectez Vercel à GitHub** : [vercel.com/new](https://vercel.com/new)
3. **Importez votre repository**
4. **Configurez les variables d'environnement** (si nécessaire)

## ⚙️ Configuration Post-Déploiement

### 1. Mettre à jour l'URL dans le service

Dans `src/services/exchangeRateService.ts`, remplacez :

```typescript
const baseUrl = process.env.NODE_ENV === 'production' 
  ? 'https://your-app-name.vercel.app' // 🔄 Remplacez par votre vraie URL Vercel
  : 'http://localhost:8080';
```

### 2. Configuration des domaines

Si vous voulez un domaine personnalisé :
1. Allez dans **Vercel Dashboard** → **Settings** → **Domains**
2. Ajoutez votre domaine personnalisé
3. Configurez les DNS selon les instructions Vercel

## 🧪 Tests après Déploiement

### 1. Test de l'API

```bash
# Remplacez YOUR_APP_NAME par votre vraie URL
curl https://YOUR_APP_NAME.vercel.app/api/exchange-rates
```

### 2. Test de l'interface

Visitez : `https://YOUR_APP_NAME.vercel.app`

### 3. Vérification des logs

Dans le **Vercel Dashboard** → **Functions** → **View Function Logs**

## 🐛 Résolution des Problèmes

### Problème : Timeout des fonctions

**Solution** : Augmenter le timeout dans `vercel.json`

```json
{
  "functions": {
    "api/exchange-rates.ts": {
      "maxDuration": 60
    }
  }
}
```

### Problème : Puppeteer ne fonctionne pas

**Solutions** :
1. Vérifiez que `@sparticuz/chromium` est installé
2. Vérifiez les logs Vercel pour les erreurs spécifiques
3. Testez d'abord localement avec `NODE_ENV=production`

### Problème : CORS

**Solution** : Les headers CORS sont configurés dans `vercel.json`

### Problème : Sélecteurs invalides

**Solutions** :
1. Vérifiez la structure HTML des sites bancaires
2. Adaptez les sélecteurs dans les fichiers scrapers
3. Utilisez les fallbacks pour les tests

## 🔄 Mise à jour des Scrapers

### Quand mettre à jour ?

- Les sites bancaires changent leur structure HTML
- Les sélecteurs CSS ne fonctionnent plus
- Nouveaux éléments à scraper

### Comment mettre à jour ?

1. **Modifiez les fichiers scrapers**
2. **Testez localement**
3. **Déployez sur Vercel** (automatique via Git)

## 📊 Monitoring

### Logs Vercel

Consultez les logs en temps réel :
- **Vercel Dashboard** → **Functions** → **View Function Logs**

### Métriques

Surveillez :
- **Temps de réponse** des fonctions
- **Taux d'erreur** des scrapers
- **Utilisation de la bande passante**

## 🔐 Sécurité

### Variables d'environnement (optionnel)

Si vous ajoutez des clés API ou configurations sensibles :

```bash
# Dans Vercel Dashboard → Settings → Environment Variables
BANK_API_KEY=your-secret-key
SCRAPING_USER_AGENT=custom-user-agent
```

### Rate Limiting

Les sites bancaires peuvent avoir des limites de taux. La configuration actuelle inclut :
- **Cache de 5 minutes** côté Vercel
- **Retry avec backoff** en cas d'échec
- **Fallback vers données mock** si échec total

## 🚀 Optimisations Avancées

### 1. Cache Redis (optionnel)

Pour un cache plus avancé, intégrez Redis :

```typescript
// Dans votre API
import redis from '@upstash/redis';

const cache = redis.fromEnv();
```

### 2. Webhook de mise à jour

Créez un webhook pour déclencher la mise à jour des taux :

```typescript
// api/webhook/update-rates.ts
export async function POST() {
  // Déclencher le scraping
  // Invalider le cache
  // Notifier les clients
}
```

### 3. Monitoring externe

Utilisez des services comme :
- **Uptime Robot** pour surveiller la disponibilité
- **Sentry** pour le monitoring d'erreurs
- **LogRocket** pour les logs avancés

## ✅ Checklist de Déploiement

- [ ] Sélecteurs CSS adaptés aux vrais sites
- [ ] Tests locaux passants
- [ ] URL Vercel mise à jour dans le service
- [ ] Déploiement Vercel réussi
- [ ] API fonctionnelle en production
- [ ] Interface utilisateur accessible
- [ ] Logs sans erreurs critiques
- [ ] Cache configuré correctement
- [ ] Fallbacks testés

---

🎉 **Votre application de taux de change est maintenant déployée sur Vercel avec scraping en temps réel !**
