import type { Lang } from '@muchomoney/core';

const fr = {
  inspect: 'Sélectionnez un bâtiment ou un chiffre pour l’agrandir.',
  stations: 'Explorer l’atelier',
  production: 'Production',
  load: 'Utilisation',
  projected: 'Ventes prévues',
  details: 'Concurrence et parts de marché',
  next: 'Capacité au prochain trimestre',
  level: (n: number) => `Taille ${n}/8`,
  legend: [
    '**Usine.** La capacité ajoute des halles, puis une tour. Plus la cadence est élevée, plus le convoyeur débite de lots. Le chantier sous la grue ouvrira au prochain trimestre.',
    '**Cour.** Les caisses empilées représentent le stock de départ. Sur le convoyeur, les colis viennent de la production prévue.',
    '**Boutique.** L’étiquette affiche le prix du lot. Les clients avec un sac seront probablement servis. Un « ! » annonce une rupture probable.',
    '**Livraisons.** Le camion passe plus souvent quand les ventes prévues montent à capacité égale. La crypto voyage par le réseau. Les chiffres ci-dessous donnent les volumes estimés.',
    '**Laboratoire.** La qualité ajoute des étages. Le budget de R&D allume les fenêtres et fait venir les chercheurs.',
    '**Panneau.** La notoriété agrandit l’enseigne. Le marketing paie les projecteurs. Une feuille verte sur l’usine signale une campagne de greenwashing.',
  ],
};

const en: typeof fr = {
  inspect: 'Select a building or a figure to zoom in.',
  stations: 'Explore the workshop',
  production: 'Output',
  load: 'Utilisation',
  projected: 'Est. sales',
  details: 'Competitors and market shares',
  next: 'Capacity next quarter',
  level: (n: number) => `Size ${n}/8`,
  legend: [
    '**Plant.** Capacity adds halls, then a tower. Higher output puts more lots on the belt. The crane marks capacity due next quarter.',
    '**Yard.** Stacked crates represent opening stock. Parcels on the conveyor come from this quarter’s planned production.',
    '**Shop.** The sign gives the price per lot. Shoppers with a bag are likely to be served. A “!” warns of a likely stockout.',
    '**Deliveries.** At the same capacity, higher expected sales mean more frequent trucks. Crypto travels over the network. The figures below give estimated volumes.',
    '**Lab.** Quality adds floors. R&D spending lights the windows and attracts researchers.',
    '**Billboard.** Brand awareness makes the sign larger. Marketing pays for the spotlights. A green leaf on the plant indicates an active greenwashing campaign.',
  ],
};

export const workshopText = (lang: Lang) => lang === 'en' ? en : fr;
