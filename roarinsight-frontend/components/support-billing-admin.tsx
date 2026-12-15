'use client';

import { useCallback, useEffect, useState } from 'react';

type BillingSettings = { active: boolean; paystackMode: 'TEST' | 'LIVE'; creditsPerUsd: number; usdNgnExchangeRate: string | number; targetCoverageMultiplier: string | number };
type Plan = { id: string; code: string; name: string; monthlyPriceNgn: number; monthlyIncludedCredits: number; active: boolean; customPrice: boolean };
type Package = { id: string; code: string; name: string; credits: number; priceNgn: number; active: boolean };

class BillingRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/support/${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new BillingRequestError(typeof payload.message === 'string' ? payload.message : 'Request failed.', response.status);
  return payload as T;
}

export function SupportBillingAdmin() {
  const [settings, setSettings] = useState<BillingSettings | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [ownerSignInRequired, setOwnerSignInRequired] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError(''); setOwnerSignInRequired(false);
    try {
      const [nextSettings, nextPlans, nextPackages] = await Promise.all([
        request<BillingSettings>('management/billing'),
        request<Plan[]>('management/plans'),
        request<Package[]>('management/credit-packages'),
      ]);
      setSettings(nextSettings);
      setPlans(Array.isArray(nextPlans) ? nextPlans.filter((item): item is Plan => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')) : []);
      setPackages(Array.isArray(nextPackages) ? nextPackages.filter((item): item is Package => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')) : []);
    } catch (err) {
      if (err instanceof BillingRequestError && (err.status === 401 || err.status === 403)) setOwnerSignInRequired(true);
      setError(err instanceof Error ? err.message : 'Could not load billing controls.');
    }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function toggleGlobalBilling() {
    if (!settings || settings.paystackMode !== 'TEST') return;
    setBusy('global'); setError(''); setNotice('');
    try {
      const next = await request<BillingSettings>('management/billing', { method: 'PATCH', body: JSON.stringify({ active: !settings.active }) });
      setSettings(next); setNotice(next.active ? 'Test-mode billing enabled.' : 'Billing disabled.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update billing.'); }
    finally { setBusy(''); }
  }

  async function togglePlan(plan: Plan) {
    setBusy(plan.id); setError(''); setNotice('');
    try {
      const updated = await request<Plan>(`management/plans/${encodeURIComponent(plan.id)}`, { method: 'PATCH', body: JSON.stringify({ active: !plan.active }) });
      setPlans((items) => items.map((item) => item.id === plan.id ? updated : item));
      setNotice(`${plan.name} ${updated.active ? 'enabled' : 'disabled'}.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update plan.'); }
    finally { setBusy(''); }
  }

  async function togglePackage(item: Package) {
    setBusy(item.id); setError(''); setNotice('');
    try {
      const updated = await request<Package>(`management/credit-packages/${encodeURIComponent(item.id)}`, { method: 'PATCH', body: JSON.stringify({ active: !item.active }) });
      setPackages((items) => items.map((current) => current.id === item.id ? updated : current));
      setNotice(`${item.name} ${updated.active ? 'enabled' : 'disabled'}.`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update credit package.'); }
    finally { setBusy(''); }
  }

  return <main className="support-dashboard">
    <header className="support-dashboard-header"><div><p className="support-eyebrow">ROARINSIGHT SUPPORT INTELLIGENCE</p><h1>Billing controls</h1><p>Platform-admin controls for approved offers and the active Paystack environment.</p></div><a href="/support">Back to support workspace</a></header>
    {error && <p className="support-notice" role="alert">{error}</p>}
    {ownerSignInRequired && <p className="support-card">Sign in through the <a href="/admin">Owner Desk</a>, then reopen this page.</p>}
    {notice && <p className="support-notice" role="status">{notice}</p>}
    {loading && <p className="support-muted">Loading billing controls…</p>}
    {!loading && settings && <>
      <section className="support-card"><h2>Payment environment</h2><p>Current Paystack mode: <strong>{settings.paystackMode || 'UNKNOWN'}</strong></p><p>Credit conversion: {Number(settings.creditsPerUsd || 0).toLocaleString()} credits per US dollar · ₦{Number(settings.usdNgnExchangeRate || 0).toLocaleString()} per US dollar · {Number(settings.targetCoverageMultiplier || 0).toFixed(3)}× cost coverage.</p>
        {settings.paystackMode !== 'TEST' ? <p className="support-notice" role="status">{settings.paystackMode === 'LIVE' ? settings.active ? 'Live billing is active. Global billing and offer changes are locked here to protect the approved live catalogue.' : 'LIVE mode is selected, but global billing is inactive. The global switch and offer changes are locked here; have the platform owner review live billing.' : 'Offer and billing controls are locked outside TEST mode.'}</p> : <div className="support-actions"><button disabled={busy === 'global'} onClick={() => void toggleGlobalBilling()}>{settings.active ? 'Disable test billing' : 'Enable test billing'}</button><span>{settings.active ? 'Test billing is enabled.' : 'Billing is disabled.'}</span></div>}
      </section>
      <section className="support-card"><h2>Subscription plans</h2><p>{settings.paystackMode === 'TEST' ? 'Enable only an approved offer needed for a test. Plan activation alone cannot charge while global billing is disabled.' : 'These approved plan prices are available in the live workspace checkout. Plan changes are locked here while LIVE is selected.'}</p><div className="support-list">{plans.map((plan) => <article key={plan.id}><h3>{plan.name}</h3><p>{plan.customPrice ? 'Custom pricing' : `₦${plan.monthlyPriceNgn.toLocaleString()} / month`} · {plan.monthlyIncludedCredits.toLocaleString()} credits · {plan.code}</p><button className={plan.active ? 'support-secondary' : ''} disabled={Boolean(busy) || settings.paystackMode !== 'TEST'} onClick={() => void togglePlan(plan)}>{busy === plan.id ? 'Saving…' : plan.active ? 'Disable plan' : 'Enable plan'}</button></article>)}</div></section>
      <section className="support-card"><h2>Credit top-ups</h2><p>{settings.paystackMode === 'TEST' ? 'Package activation is for approved TEST purchases.' : 'Approved packages appear in live workspace checkout. Package changes are locked while LIVE is selected.'}</p><div className="support-list">{packages.map((item) => <article key={item.id}><h3>{item.name}</h3><p>₦{item.priceNgn.toLocaleString()} · {item.credits.toLocaleString()} credits · {item.code}</p><button className={item.active ? 'support-secondary' : ''} disabled={Boolean(busy) || settings.paystackMode !== 'TEST'} onClick={() => void togglePackage(item)}>{busy === item.id ? 'Saving…' : item.active ? 'Disable package' : 'Enable package'}</button></article>)}</div></section>
    </>}
    <button className="support-secondary" onClick={() => void refresh()} disabled={loading || Boolean(busy)}>Refresh status</button>
  </main>;
}
