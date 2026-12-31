/* PactPay Monetization — Free tier limits, AdMob banner & rewarded joker hooks,
   and PactPay Pro auto-renewable subscription (StoreKit 2 / Google Play Billing). */
(function (root) {
  const STORE_KEY = 'pactpay.entitlements.v1';
  const FREE_MAX_ACTIVE_PACTS = 2;
  const PLANS = {
    monthly: {
      id: 'com.jetuil.pactpay.pro.monthly',
      priceEur: 3.99,
      trialDays: 3,
      period: 'month'
    },
    yearly: {
      id: 'com.jetuil.pactpay.pro.yearly',
      priceEur: 24.99,
      trialDays: 3,
      period: 'year',
      savingsPct: 48
    }
  };

  function getStorage() {
    try { return (typeof localStorage !== 'undefined' ? localStorage : root.localStorage) || null; } catch { return null; }
  }

  function monthKey(now = Date.now()) {
    const d = new Date(now);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function defaultState() {
    return {
      pro: false,
      planId: null,
      trialEndsAt: null,
      purchasedAt: null,
      rewardedJokerMonths: {}
    };
  }

  function loadState() {
    const st = getStorage();
    if (!st) return defaultState();
    try {
      const parsed = JSON.parse(st.getItem(STORE_KEY));
      return parsed && typeof parsed === 'object'
        ? { ...defaultState(), ...parsed, rewardedJokerMonths: parsed.rewardedJokerMonths || {} }
        : defaultState();
    } catch {
      return defaultState();
    }
  }

  function saveState(state) {
    const st = getStorage();
    if (!st) return;
    try { st.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }

  function getNativePlugins() {
    const g = typeof globalThis !== 'undefined' ? globalThis : root;
    return g.Capacitor?.isNativePlatform?.() ? g.Capacitor.Plugins : null;
  }

  const Monetization = {
    FREE_MAX_ACTIVE_PACTS,
    PLANS,

    state() {
      return loadState();
    },

    isPro() {
      return Boolean(loadState().pro);
    },

    canCreatePact(activePactCount) {
      if (this.isPro()) return { allowed: true, limit: Infinity };
      return {
        allowed: activePactCount < FREE_MAX_ACTIVE_PACTS,
        limit: FREE_MAX_ACTIVE_PACTS,
        remaining: Math.max(0, FREE_MAX_ACTIVE_PACTS - activePactCount)
      };
    },

    canClaimRewardedJoker(now = Date.now()) {
      const st = loadState();
      if (st.pro) return true;
      return !st.rewardedJokerMonths[monthKey(now)];
    },

    async watchRewardedAdForJoker(now = Date.now()) {
      const mKey = monthKey(now);
      const st = loadState();
      if (!st.pro && st.rewardedJokerMonths[mKey]) {
        return { ok: false, reason: 'monthly_limit_reached' };
      }
      const plugins = getNativePlugins();
      try {
        if (plugins?.AdMob?.prepareRewardVideoAd && plugins?.AdMob?.showRewardVideoAd) {
          await plugins.AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-3940256099942544/5224354917', npa: true });
          await plugins.AdMob.showRewardVideoAd();
        }
      } catch {
        return { ok: false, reason: 'ad_unavailable' };
      }
      st.rewardedJokerMonths[mKey] = now;
      saveState(st);
      return { ok: true, month: mKey };
    },

    async showBannerAd() {
      if (this.isPro()) return { shown: false, reason: 'pro_ad_free' };
      const plugins = getNativePlugins();
      try {
        if (plugins?.AdMob?.showBanner) {
          await plugins.AdMob.showBanner({
            adId: 'ca-app-pub-3940256099942544/6300978111',
            position: 'BOTTOM_CENTER',
            npa: true
          });
          return { shown: true, native: true };
        }
      } catch { /* fallback to web slot */ }
      return { shown: true, native: false };
    },

    async hideBannerAd() {
      const plugins = getNativePlugins();
      try {
        if (plugins?.AdMob?.hideBanner) await plugins.AdMob.hideBanner();
      } catch { /* ignore */ }
    },

    async subscribe(planKey = 'yearly', now = Date.now()) {
      const plan = PLANS[planKey] || PLANS.yearly;
      const plugins = getNativePlugins();
      if (plugins?.Purchases?.purchasePackage) {
        try {
          const res = await plugins.Purchases.purchasePackage({ identifier: plan.id });
          if (!res?.customerInfo?.entitlements?.active?.pro) {
            return { ok: false, reason: 'cancelled' };
          }
        } catch (err) {
          return { ok: false, reason: err?.message || 'store_error' };
        }
      }
      const st = loadState();
      st.pro = true;
      st.planId = plan.id;
      st.purchasedAt = now;
      st.trialEndsAt = now + plan.trialDays * 864e5;
      saveState(st);
      await this.hideBannerAd();
      return { ok: true, plan };
    },

    async restorePurchases() {
      const plugins = getNativePlugins();
      if (plugins?.Purchases?.restorePurchases) {
        try {
          const res = await plugins.Purchases.restorePurchases();
          const active = Boolean(res?.customerInfo?.entitlements?.active?.pro);
          const st = loadState();
          st.pro = active;
          saveState(st);
          if (active) await this.hideBannerAd();
          return { ok: true, restored: active };
        } catch (err) {
          return { ok: false, restored: false, reason: err?.message || 'restore_failed' };
        }
      }
      const st = loadState();
      return { ok: true, restored: Boolean(st.pro) };
    },

    resetForTests() {
      const st = getStorage();
      if (st) st.removeItem(STORE_KEY);
    }
  };

  if (typeof module !== 'undefined') module.exports = Monetization;
  else root.Monetization = Monetization;
})(this);
