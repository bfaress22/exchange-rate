# 🚀 Quick Start - Mad Currency Watch

## ✅ **Problème résolu !**

L'erreur `Failed to resolve import "next/server"` a été **corrigée**. Le projet utilise maintenant la syntaxe **Vercel Functions** compatible avec Vite.

## 🏃‍♂️ **Démarrage rapide**

### **1. Installation des nouvelles dépendances**
```bash
cd mad-currency-watch
npm install
```

### **2. Démarrage en développement**
```bash
npm run dev
```
✅ **Interface accessible** : http://localhost:8080  
⚠️ **APIs non accessibles** en local (normal avec Vite)

### **3. Test de l'interface**
```bash
# Dans un autre terminal
npm run test:scrapers
```

### **4. Déploiement sur Vercel**
```bash
# Installer le CLI Vercel (si pas déjà fait)
npm i -g vercel

# Se connecter et déployer
vercel login
npm run deploy
```

## 🎯 **Ce qui fonctionne maintenant**

| Fonctionnalité | Statut | Notes |
|----------------|---------|-------|
| ✅ Interface React | Fonctionnel | Accessible en local et production |
| ✅ Données mock | Fonctionnel | Utilisées automatiquement en local |
| ✅ Configuration Vercel | Prête | API Functions configurées |
| ✅ Scrapers Puppeteer | Prêts | Fonctionneront après déploiement |
| ⏳ Sélecteurs CSS | À adapter | Selon vrais sites bancaires |

## 🔧 **Prochaines étapes**

### **1. Adapter les sélecteurs (OBLIGATOIRE)**
Éditez les fichiers suivants selon la structure HTML réelle des sites :
- `api/scrapers/bank-populaire.ts` (lignes 12-21)
- `api/scrapers/attijariwafa.ts` (lignes 12-21)

### **2. Mettre à jour l'URL de production**
Dans `src/services/exchangeRateService.ts` ligne 69 :
```typescript
const baseUrl = process.env.NODE_ENV === 'production' 
  ? 'https://YOUR-APP-NAME.vercel.app' // 🔄 Votre vraie URL Vercel
  : 'http://localhost:8080';
```

### **3. Tester en production**
Après déploiement, testez :
- Interface : `https://your-app.vercel.app`
- API : `https://your-app.vercel.app/api/exchange-rates`

## 📚 **Documentation disponible**

- `VITE_VERCEL_SETUP.md` - Explication du problème résolu
- `DEPLOYMENT_GUIDE.md` - Guide de déploiement détaillé
- `README_PUPPETEER.md` - Documentation technique complète
- `INTEGRATION_COMPLETE.md` - Vue d'ensemble de l'intégration

## 🚨 **Points importants**

### **Pourquoi les API ne marchent pas en local ?**
- **Normal** : Vite ne peut pas servir les Vercel Functions
- **Solution** : Les API ne fonctionnent qu'après déploiement
- **Développement** : L'app utilise les données mock automatiquement

### **L'interface fonctionne-t-elle ?**
- ✅ **Oui** : Interface React accessible en local
- ✅ **Oui** : Données mock affichées correctement
- ✅ **Oui** : Tous les composants fonctionnent

### **Comment tester le scraping ?**
- **En local** : Impossible (normal)
- **En production** : Après déploiement Vercel
- **Fallback** : Données mock en cas d'échec

## 🎉 **Vous êtes prêt !**

Votre projet est maintenant :
- ✅ **Techniquement fonctionnel**
- ✅ **Prêt pour le déploiement**
- ✅ **Compatible Vite + Vercel**
- ⏳ **Besoin d'adaptation des sélecteurs**

---

**🚀 Lancez `npm run dev` et commencez à développer !**
