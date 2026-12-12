import type { Lang } from '@muchomoney/core';
import { enLots, frLots } from '../../../i18n/quarterClose';

const fr = {
  lead: (company: string, profit: string, profitable: boolean, direction: number) => {
    if (profitable && direction < 0) return `${company} gagne ${profit}, votre fortune recule`;
    if (!profitable && direction > 0) return `${company} perd ${profit}, votre fortune progresse`;
    return `${company} ${profitable ? 'gagne' : 'perd'} ${profit} ce trimestre`;
  },
  distinction: 'Le bénéfice appartient à l’entreprise. Votre score additionne votre argent et la valeur de vos actions, puis retire votre dette personnelle.',
  shares: (count: number, label: string) => `${label} ${count === 1 ? 'action' : 'actions'} à l’ouverture`,
  effect: 'Effet du cours',
  driver: 'Premier facteur de variation',
  priceNote: 'Effet du cours sur les actions détenues au départ. Les achats et ventes de titres sont comptés dans les autres mouvements.',
  detail: 'Argent personnel, portefeuille et emprunt',
  cash: 'Trésorerie de l’entreprise',
  current: (date: string) => `À vous de jouer · ${date}`,
  today: 'D’après vos réglages actuels',
  returnAction: 'Voir mes options',
  visit: 'Ouvrir l’atelier',
  prompts: {
    return: 'Vous ne dirigez plus d’entreprise. Examinez les conditions de création d’une start-up ou de reprise du contrôle en Bourse.',
    idle: 'Rien à vendre. Vérifiez le coût du lot avant de redémarrer la production.',
    reviewPrice: 'Votre prix est inférieur au coût de production estimé. Essayez un prix plus élevé et surveillez la demande.',
    planCapacity: 'Même à pleine capacité, il manquerait des lots. Comparez le coût d’une extension pour le trimestre suivant à l’effet d’une hausse de prix dès maintenant.',
    limitReached: 'La capacité du site est au plafond. Essayez une hausse de prix et surveillez la demande.',
    meetDemand: 'Une rupture se dessine. Vous avez encore de la capacité pour ajuster la production.',
    useStock: 'Des invendus sont probables. Déduisez le stock disponible de la demande estimée avant de fixer la production.',
    construction: 'Une extension est en cours. Vérifiez ce que vous pouvez livrer ce trimestre avec la capacité déjà en service.',
    checkPrice: 'L’offre suit la demande. Comparez votre prix à ceux des concurrents et vérifiez la marge estimée.',
  },
  forecast: 'Prévision et clôture',
  forecastIntro: 'Dernière estimation avant la clôture, aux prix alors connus des concurrents.',
  forecastNote: 'Pour comparer les deux colonnes, on retranche du chiffre d’affaires le coût des lots produits. La marge brute tient aussi compte du stock. Le résultat net intègre les autres charges.',
  headers: ['Indicateur', 'Prévu', 'Réalisé', 'Écart'],
  metrics: { sales: 'Ventes', demand: 'Demande', production: 'Production¹', productionMargin: 'CA − coût de production' },
  targetNote: '¹ La prévision reprend votre objectif avant les limites de capacité et de financement. Volumes en lots.',
  lost: (n: number, label: string) => `La demande a dépassé vos ventes de ${label} ${frLots(n)}.`,
  extra: (n: number, label: string) => `Il reste ${label} ${frLots(n)} en stock après péremption.`,
  noForecast: 'Aucune prévision conservée pour cette clôture.',
};

const en: typeof fr = {
  lead: (company, profit, profitable, direction) => {
    if (profitable && direction < 0) return `${company} earned ${profit} while your net worth fell`;
    if (!profitable && direction > 0) return `${company} lost ${profit} while your net worth rose`;
    return `${company} ${profitable ? 'earned' : 'lost'} ${profit} this quarter`;
  },
  distinction: 'Profit belongs to the company. Your score adds personal cash to the value of your shares and subtracts your personal debt.',
  shares: (count, label) => `${label} ${count === 1 ? 'share' : 'shares'} at opening`,
  effect: 'Price effect',
  driver: 'Largest contributor to the change',
  priceNote: 'Price effect on the shares held at opening. Trades during the quarter are included in other movements.',
  detail: 'Personal cash, portfolio and loan',
  cash: 'Company cash',
  current: date => `Your move · ${date}`,
  today: 'Based on your current settings',
  returnAction: 'View my options',
  visit: 'Open workshop',
  prompts: {
    return: 'You no longer run a company. Review the terms for founding a start-up or taking control through the stock market.',
    idle: 'Nothing to sell. Check the cost per lot before restarting production.',
    reviewPrice: 'Your price is below the estimated cost of production. Try a higher price and watch demand.',
    planCapacity: 'Even at full capacity you may run short. Compare the cost of expanding next quarter with the impact of a higher price now.',
    limitReached: 'This site has reached its capacity limit. Try a higher price and watch demand.',
    meetDemand: 'A shortage looks likely. You have spare capacity to adjust production.',
    useStock: 'Unsold lots look likely. Subtract the stock on hand from estimated demand before setting output.',
    construction: 'Expansion is underway. Check what you can deliver this quarter with the capacity already available.',
    checkPrice: 'Supply and demand look close. Compare your price with rivals and check the estimated margin.',
  },
  forecast: 'Forecast vs. close',
  forecastIntro: 'Last estimate before the close using the competitor prices known at the time.',
  forecastNote: 'Both columns subtract the cost of lots produced from revenue. Gross margin also accounts for changes in inventory. Net income includes other expenses.',
  headers: ['Metric', 'Forecast', 'Actual', 'Change'],
  metrics: { sales: 'Sales', demand: 'Demand', production: 'Production¹', productionMargin: 'Revenue − output cost' },
  targetNote: '¹ Planned output is your target before capacity and financing limits. Volumes in lots.',
  lost: (n, label) => `${label} ${enLots(n)} of unmet demand`,
  extra: (n, label) => `${label} ${enLots(n)} left in stock after spoilage`,
  noForecast: 'No forecast was saved for this close.',
};

export const readingText = (lang: Lang) => lang === 'en' ? en : fr;
