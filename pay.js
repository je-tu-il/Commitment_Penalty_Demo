/* Paiement. Aujourd'hui : simulation, aucun argent ne bouge. Voir docs/PAIEMENT.md pour le branchement Stripe.
   Le vrai module aura la même forme : saveCard() ouvre Stripe, et c'est le serveur, jamais le téléphone, qui débite. */
const Pay = {
  live: false,
  async saveCard() { return { ok: true, label: 'Simulation' }; }
};
