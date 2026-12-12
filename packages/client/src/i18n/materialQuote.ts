import type { Lang } from '@muchomoney/core';

const fr = {
  draft: 'Préparer un achat groupé',
  title: 'Devis des matières manquantes',
  intro: 'Ajustez les lots entiers. Saisissez 0 pour écarter une matière. La proposition répartit le budget dans l’ordre du marché.',
  need: 'Besoin non couvert', stock: 'Surplus en stock', remaining: 'Manque restant',
  rounding: (need: string, lots: string, extra: string) => `${need} à couvrir · achat de ${lots} · ${extra} en stock après production`,
  partial: (lots: string, remaining: string) => `Achat de ${lots} · reste à couvrir ${remaining}`,
  order: 'Lots à acheter', max: 'Maximum utile', now: 'Achat immédiat', wait: 'Urgence sans achat', residual: 'Urgence restante',
  current: 'Trésorerie', reserved: 'Réserve de clôture', spendable: 'Budget disponible', after: 'Solde après achat',
  caveat: 'Le devis réserve les obligations et les mises. Les coûts d’urgence sont estimés au cours majoré, avec la hausse du cours après vos achats. Ils peuvent changer d’ici la clôture.',
  contracts: 'Les contrats sont servis en premier. Pour les lots dus, l’estimation inclut la pénalité et la vente perdue.',
  compare: 'Total estimé avec cet achat', saving: 'Économie estimée', extraCost: 'Surcoût estimé',
  changed: 'Le marché, les besoins ou la trésorerie ont changé. Vérifiez le nouveau devis avant de confirmer.',
  refresh: 'Recalculer le devis', unaffordable: 'Ces achats entameraient la réserve. Réduisez les quantités.',
  invalid: 'Saisissez un entier entre 0 et le maximum.', empty: 'Aucun lot sélectionné.',
  submit: (n: number, sum: string) => `Confirmer ${n} achat${n > 1 ? 's' : ''} · ${sum}`,
  cancel: 'Annuler', done: 'Fermer', sending: 'Achats en cours…', success: 'Achats confirmés',
  stopped: 'Envoi interrompu', accepted: 'Montant débité', method: 'Comment le devis est calculé', check: 'Vérifiez votre stock avant de renouveler un ordre sans confirmation.',
  safety: 'Les achats sont exécutés un par un. En cas de refus ou de variation du cours, les achats confirmés restent acquis et la suite s’arrête.',
};

const en: typeof fr = {
  draft: 'Prepare a combined order',
  title: 'Material shortfall quote',
  intro: 'Adjust whole lots. Enter 0 to skip a commodity. The suggested quantities allocate your budget in market order.',
  need: 'Uncovered need', stock: 'Surplus in stock', remaining: 'Remaining gap',
  rounding: (need, lots, extra) => `${need} needed · ${lots} charged · ${extra} left in stock after production`,
  partial: (lots, remaining) => `${lots} bought · ${remaining} still needed`,
  order: 'Lots to buy', max: 'Useful limit', now: 'Buy now', wait: 'Emergency if you wait', residual: 'Remaining emergency cost',
  current: 'Cash', reserved: 'Closing reserve', spendable: 'Available budget', after: 'Balance after purchase',
  caveat: 'The quote sets aside obligations and bids. Estimated emergency costs include the markup and the price impact of your purchases. Prices may still change before close.',
  contracts: 'Contracts come first. For undelivered lots the estimate includes penalties and lost sales.',
  compare: 'Estimated total with this order', saving: 'Estimated saving', extraCost: 'Estimated extra cost',
  changed: 'Prices, needs or cash have changed. Check a fresh quote before confirming.',
  refresh: 'Refresh quote', unaffordable: 'These orders would use the closing reserve. Reduce quantities.',
  invalid: 'Enter a whole number between 0 and the limit.', empty: 'No lots selected.',
  submit: (n, sum) => `Confirm ${n} purchase${n > 1 ? 's' : ''} · ${sum}`,
  cancel: 'Cancel', done: 'Close', sending: 'Buying…', success: 'Purchases confirmed',
  stopped: 'Orders stopped', accepted: 'Amount charged', method: 'How the quote is calculated', check: 'Check stock before repeating any unconfirmed order.',
  safety: 'Orders run one at a time. If an order fails or prices change, confirmed purchases stand and the rest stop.',
};

export const materialQuoteText = (lang: Lang) => lang === 'en' ? en : fr;
