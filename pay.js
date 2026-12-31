/* PactPay — Virtual stakes pot & friend-witness pledge helper.
   No bank card or real-money debit is performed by PactPay; in-app purchases
   for PactPay Pro are handled exclusively via monetization.js (StoreKit / Play Billing). */
const Pay = {
  virtualPotOnly: true,
  async confirmPledge() {
    return { ok: true, mode: 'virtual_stakes_pot' };
  }
};
