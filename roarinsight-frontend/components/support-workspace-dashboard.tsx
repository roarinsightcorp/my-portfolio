'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';

type Workspace = { id: string; name: string; publicId: string; business: { name: string }; chatbot?: { displayName: string; welcomeText: string; primaryColor: string; allowedDomains: string[]; enabled: boolean } | null };
type Faq = { id: string; question: string; answer: string; status: string; category: string | null };
type Summary = { totals: { conversations: number; contactRequests: number; publishedFaqs: number; faqsNeedingReview: number }; usage: { requests: number; inputTokens: number; outputTokens: number; estimatedCostUsd: number }; trend: { date: string; conversations: number; requests: number }[] };
type Conversation = { id: string; createdAt: string; messages: { role: string; content: string; createdAt: string }[] };
type Tab = 'overview' | 'conversations' | 'faqs' | 'requests' | 'billing' | 'settings';
type Wallet = { buckets: Record<string, number>; total: number; reserved: number; available: number };
type CreditPackage = { id: string; code: string; name: string; credits: number; priceNgn: number };
type SubscriptionPlan = { id: string; code: string; name: string; description?: string | null; monthlyPriceNgn: number; monthlyIncludedCredits: number; seatLimit: number; maxWorkspaces: number; customPrice: boolean };
type WorkspaceSubscription = { id: string; status: string; currentPeriodEnd: string | null; cancelAtPeriodEnd: boolean; plan: { name: string; monthlyPriceNgn: number; monthlyIncludedCredits: number } | null } | null;

async function supportRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/auth/support/${path}`, { ...init, credentials: 'same-origin', cache: 'no-store', headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = typeof payload.message === 'string' ? payload.message : 'Request failed.';
    throw new Error(error);
  }
  return payload as T;
}

export function SupportWorkspaceDashboard() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [requests, setRequests] = useState<{ id: string; name: string; email: string; subject: string; message: string; createdAt: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [selectedConversation, setSelectedConversation] = useState('');
  const [displayName, setDisplayName] = useState('Support assistant');
  const [welcomeText, setWelcomeText] = useState('Hello! How can we help?');
  const [primaryColor, setPrimaryColor] = useState('#2563eb');
  const [allowedDomains, setAllowedDomains] = useState('');
  const [configSaved, setConfigSaved] = useState(false);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<WorkspaceSubscription>(null);
  const [paymentNotice, setPaymentNotice] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState('');
  const processedPaymentReference = useRef('');

  const loadWorkspaces = useCallback(async () => {
    try {
      const result = await supportRequest<Workspace[]>('workspaces');
      setWorkspaces(result);
      setWorkspaceId((current) => current || result[0]?.id || '');
      setError(result.length ? '' : 'Create a workspace to get started.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load workspaces.'); }
  }, []);

  useEffect(() => { void loadWorkspaces(); }, [loadWorkspaces]);

  useEffect(() => {
    if (!workspaceId || typeof window === 'undefined') return;
    const callbackParams = new URLSearchParams(window.location.search);
    if (callbackParams.get('payment') !== 'return') return;
    const reference = callbackParams.get('reference') || callbackParams.get('trxref') || '';
    if (!reference || processedPaymentReference.current === reference) return;
    processedPaymentReference.current = reference;
    let cancelled = false;
    void supportRequest<{ status: string; credits: number }>(`payments/verify?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'POST', body: JSON.stringify({ reference }) })
      .then((result) => {
        if (cancelled) return;
        if (result.status === 'PAID') {
          setPaymentNotice(`Payment confirmed. ${Number(result.credits || 0).toLocaleString()} credits added.`);
          setTab('billing');
          window.history.replaceState(null, '', window.location.pathname);
        } else if (['failed', 'abandoned'].includes(result.status.toLowerCase())) {
          setPaymentNotice('The Paystack payment was not completed. No credits were added.');
          window.history.replaceState(null, '', window.location.pathname);
        } else {
          setPaymentNotice('Paystack is still processing the payment. Refresh this page shortly to check again.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        processedPaymentReference.current = '';
        setPaymentNotice(err instanceof Error ? `Could not verify the payment: ${err.message}` : 'Could not verify the payment. Refresh this page to try again.');
      });
    return () => { cancelled = true; };
  }, [workspaceId]);

  const loadTab = useCallback(async () => {
    if (!workspaceId) return;
    setBusy(true); setError('');
    try {
      if (tab === 'overview') setSummary(await supportRequest<Summary>(`dashboard?workspaceId=${encodeURIComponent(workspaceId)}`));
      if (tab === 'faqs') setFaqs(await supportRequest<Faq[]>(`faqs?workspaceId=${encodeURIComponent(workspaceId)}`));
      if (tab === 'conversations') setConversations(await supportRequest<Conversation[]>(`conversations?workspaceId=${encodeURIComponent(workspaceId)}`));
      if (tab === 'requests') setRequests(await supportRequest<typeof requests>(`requests?workspaceId=${encodeURIComponent(workspaceId)}`));
      if (tab === 'billing') {
        const [nextWallet, nextPackages, nextPlans, nextSubscription] = await Promise.all([supportRequest<Wallet>(`wallet?workspaceId=${encodeURIComponent(workspaceId)}`), supportRequest<CreditPackage[]>('credit-packages'), supportRequest<SubscriptionPlan[]>('plans'), supportRequest<WorkspaceSubscription>(`subscription?workspaceId=${encodeURIComponent(workspaceId)}`)]);
        setWallet(nextWallet && typeof nextWallet === 'object' ? { ...nextWallet, buckets: nextWallet.buckets && typeof nextWallet.buckets === 'object' ? nextWallet.buckets : {}, available: Number(nextWallet.available) || 0, reserved: Number(nextWallet.reserved) || 0 } : { buckets: {}, total: 0, reserved: 0, available: 0 });
        setPackages(Array.isArray(nextPackages) ? nextPackages.filter((item): item is CreditPackage => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')) : []);
        setPlans(Array.isArray(nextPlans) ? nextPlans.filter((plan): plan is SubscriptionPlan => Boolean(plan && typeof plan.id === 'string' && typeof plan.name === 'string')) : []);
        setSubscription(nextSubscription && typeof nextSubscription === 'object' && nextSubscription.plan && typeof nextSubscription.plan.name === 'string' ? nextSubscription : null);
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load workspace data.'); }
    finally { setBusy(false); }
  }, [workspaceId, tab]);
  useEffect(() => { void loadTab(); }, [loadTab]);

  async function createWorkspace(event: FormEvent) {
    event.preventDefault(); if (!workspaceName.trim()) return;
    setBusy(true); setError('');
    try {
      const result = await supportRequest<{ workspace: Workspace }>('workspaces', { method: 'POST', body: JSON.stringify({ name: workspaceName.trim() }) });
      setWorkspaces((all) => [...all, result.workspace]); setWorkspaceId(result.workspace.id); setWorkspaceName('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create workspace.'); }
    finally { setBusy(false); }
  }

  async function addFaq(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try { await supportRequest<Faq>(`faqs?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'POST', body: JSON.stringify({ question, answer }) }); setQuestion(''); setAnswer(''); await loadTab(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save FAQ.'); } finally { setBusy(false); }
  }

  async function setFaqStatus(faq: Faq, status: string) {
    setError('');
    try { await supportRequest<Faq>(`faqs/${encodeURIComponent(faq.id)}?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await loadTab(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update FAQ.'); }
  }

  async function buyCredits(packageId: string) {
    const selected = packages.find((item) => item.id === packageId);
    if (!selected || !activeWorkspace) return;
    const accepted = window.confirm(`Buy ${selected.name} for ${activeWorkspace.name}?\n\n₦${selected.priceNgn.toLocaleString()} one-time\n${selected.credits.toLocaleString()} credits\n\nYou’ll continue to Paystack to complete payment.`);
    if (!accepted) return;
    setError('');
    setCheckoutBusy(packageId);
    try {
      const result = await supportRequest<{ authorizationUrl: string }>(`payments/initialize?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'POST', body: JSON.stringify({ packageId }) });
      window.location.assign(result.authorizationUrl);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not start credit purchase.'); setCheckoutBusy(''); }
  }

  async function subscribe(planId: string) {
    const selected = plans.find((plan) => plan.id === planId);
    if (!selected || !activeWorkspace) return;
    const accepted = window.confirm(`Subscribe ${activeWorkspace.name} to ${selected.name}?\n\n₦${selected.monthlyPriceNgn.toLocaleString()} per month\n${selected.monthlyIncludedCredits.toLocaleString()} credits each month\n${selected.seatLimit} seats · ${selected.maxWorkspaces} workspaces\n\nThe subscription renews monthly until cancelled. You’ll continue to Paystack to complete payment.`);
    if (!accepted) return;
    setError('');
    setCheckoutBusy(planId);
    try {
      const result = await supportRequest<{ authorizationUrl: string }>(`subscriptions/initialize?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'POST', body: JSON.stringify({ planId }) });
      window.location.assign(result.authorizationUrl);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not start subscription checkout.'); setCheckoutBusy(''); }
  }

  async function cancelSubscription() {
    if (!subscription?.currentPeriodEnd) return;
    const accepted = window.confirm(`Cancel renewal for ${subscription.plan?.name || 'this subscription'}?\n\nAccess and included credits remain available until ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}. No further monthly renewal will be requested.`);
    if (!accepted) return;
    setError('');
    setCheckoutBusy('cancel');
    try {
      const result = await supportRequest<{ cancelAtPeriodEnd: boolean; currentPeriodEnd: string | null }>(`subscriptions/cancel?workspaceId=${encodeURIComponent(workspaceId)}`, { method: 'POST' });
      setSubscription((current) => current ? { ...current, cancelAtPeriodEnd: result.cancelAtPeriodEnd, currentPeriodEnd: result.currentPeriodEnd } : current);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not cancel subscription renewal.'); }
    finally { setCheckoutBusy(''); }
  }

  const activeWorkspace = workspaces.find((item) => item.id === workspaceId);
  useEffect(() => {
    const config = activeWorkspace?.chatbot;
    if (!config) return;
    setDisplayName(config.displayName); setWelcomeText(config.welcomeText); setPrimaryColor(config.primaryColor); setAllowedDomains(config.allowedDomains.join(', '));
  }, [activeWorkspace]);

  async function saveConfig(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setConfigSaved(false);
    try {
      const updated = await supportRequest<NonNullable<Workspace['chatbot']>>(`workspaces/${encodeURIComponent(workspaceId)}/chatbot`, { method: 'PATCH', body: JSON.stringify({ displayName, welcomeText, primaryColor, allowedDomains: allowedDomains.split(',').map((domain) => domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')).filter(Boolean) }) });
      setWorkspaces((items) => items.map((item) => item.id === workspaceId ? { ...item, chatbot: updated } : item)); setConfigSaved(true);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not save chatbot settings.'); } finally { setBusy(false); }
  }

  return <main className="support-dashboard">
    <header className="support-dashboard-header">
      <div><p className="support-eyebrow">ROARINSIGHT SUPPORT INTELLIGENCE</p><h1>Support workspace</h1><p>Manage conversations, contact requests, and your customer FAQ centre.</p></div>
      {workspaces.length > 0 && <label className="support-workspace-picker">Workspace<select value={workspaceId} onChange={(event) => setWorkspaceId(event.target.value)}>{workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </header>
    {error && <p className="support-notice" role="status">{error}</p>}
    {paymentNotice && <p className="support-notice" role="status">{paymentNotice}</p>}
    {!workspaces.length ? <section className="support-card"><h2>Create your first workspace</h2><p>Each workspace has its own chatbot settings, support records, and FAQs.</p><form onSubmit={createWorkspace} className="support-inline-form"><input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Business or website name" maxLength={120} required /><button disabled={busy}>Create workspace</button></form></section> : <>
      <nav className="support-tabs" aria-label="Support workspace sections">{(['overview','conversations','requests','faqs','billing','settings'] as Tab[]).map((item) => <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item === 'requests' ? 'Contact requests' : item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
      {busy && <p className="support-muted">Loading…</p>}
      {tab === 'overview' && summary && <>
        <section className="support-metrics">{[['Conversations',summary.totals.conversations],['Contact requests',summary.totals.contactRequests],['Published FAQs',summary.totals.publishedFaqs],['Needs FAQ review',summary.totals.faqsNeedingReview]].map(([label,value]) => <article className="support-card" key={label}><span>{label}</span><strong>{value}</strong></article>)}</section>
        <section className="support-card"><h2>Last 30 days</h2><p>{summary.usage.requests} AI responses · {summary.usage.inputTokens + summary.usage.outputTokens} tokens · estimated cost ${summary.usage.estimatedCostUsd.toFixed(4)}</p><div className="support-trend">{summary.trend.map((day) => <div key={day.date} title={`${day.date}: ${day.conversations} chats, ${day.requests} requests`}><span style={{ height: `${Math.max(4, Math.min(100, (day.conversations + day.requests) * 8))}%` }} /></div>)}</div><div className="support-legend">Daily chat and contact volume</div></section>
      </>}
      {tab === 'conversations' && <section className="support-card"><h2>Recent conversations</h2>{!conversations.length ? <p>No conversations recorded yet.</p> : <div className="support-list">{conversations.map((conversation) => <article key={conversation.id}><button className="support-list-title" onClick={() => setSelectedConversation(selectedConversation === conversation.id ? '' : conversation.id)}>{new Date(conversation.createdAt).toLocaleString()} · {conversation.messages.length} messages</button>{selectedConversation === conversation.id && <div className="support-transcript">{conversation.messages.map((message, index) => <p key={`${conversation.id}-${index}`}><b>{message.role === 'user' ? 'Visitor' : 'Assistant'}:</b> {message.content}</p>)}</div>}</article>)}</div>}</section>}
      {tab === 'requests' && <section className="support-card"><h2>Contact requests</h2>{!requests.length ? <p>No requests recorded yet.</p> : <div className="support-list">{requests.map((request) => <article key={request.id}><h3>{request.subject}</h3><p>{request.name} · {request.email} · {new Date(request.createdAt).toLocaleString()}</p><p>{request.message}</p></article>)}</div>}</section>}
      {tab === 'billing' && wallet && <div className="support-two-col"><section className="support-card"><h2>Credit wallet</h2><div className="support-metrics"><article><span>Available</span><strong>{wallet.available.toLocaleString()}</strong></article><article><span>Reserved</span><strong>{wallet.reserved.toLocaleString()}</strong></article></div><p>Purchased credits: {(wallet.buckets.PURCHASED || 0).toLocaleString()} · Subscription credits: {(wallet.buckets.SUBSCRIPTION || 0).toLocaleString()}</p></section>{subscription?.plan && <section className="support-card"><h2>Current subscription</h2><p>{subscription.plan.name} · ₦{subscription.plan.monthlyPriceNgn.toLocaleString()} / month · {subscription.plan.monthlyIncludedCredits.toLocaleString()} credits</p><p>{subscription.cancelAtPeriodEnd ? 'Renewal cancelled' : 'Renews monthly'}{subscription.currentPeriodEnd ? ` · Period ends ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}` : ''}</p>{!subscription.cancelAtPeriodEnd && subscription.status === 'ACTIVE' && <button className="support-secondary" disabled={Boolean(checkoutBusy)} onClick={() => void cancelSubscription()}>Cancel at period end</button>}</section>}<section className="support-card"><h2>Subscription plans</h2>{!plans.length ? <p>No subscription plans are currently available for this workspace.</p> : <div className="support-list">{plans.map((plan) => <article key={plan.id}><h3>{plan.name}</h3><p>{plan.customPrice ? 'Custom pricing' : `₦${plan.monthlyPriceNgn.toLocaleString()} / month`} · {plan.monthlyIncludedCredits.toLocaleString()} credits · {plan.seatLimit} seats · {plan.maxWorkspaces} workspaces</p>{plan.description && <p>{plan.description}</p>}{!plan.customPrice && <button disabled={Boolean(checkoutBusy)} onClick={() => void subscribe(plan.id)}>{checkoutBusy === plan.id ? 'Opening checkout…' : 'Review & subscribe'}</button>}</article>)}</div>}</section><section className="support-card"><h2>Credit top-ups</h2>{!packages.length ? <p>No credit top-ups are currently available.</p> : <div className="support-list">{packages.map((item) => <article key={item.id}><h3>{item.name}</h3><p>{item.credits.toLocaleString()} credits · ₦{item.priceNgn.toLocaleString()}</p><button disabled={Boolean(checkoutBusy)} onClick={() => void buyCredits(item.id)}>{checkoutBusy === item.id ? 'Opening checkout…' : 'Review & buy once'}</button></article>)}</div>}</section></div>}
      {tab === 'faqs' && <div className="support-two-col"><section className="support-card"><h2>Add an FAQ</h2><p>New answers stay in Draft until you publish them.</p><form onSubmit={addFaq} className="support-form"><label>Question<input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={300} required /></label><label>Answer<textarea value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={10000} rows={5} required /></label><button disabled={busy}>Save draft</button></form></section><section className="support-card"><h2>FAQ review</h2>{!faqs.length ? <p>No FAQs yet.</p> : <div className="support-list">{faqs.map((faq) => <article key={faq.id}><span className={`support-status support-status-${faq.status.toLowerCase()}`}>{faq.status.replace('_',' ')}</span><h3>{faq.question}</h3><p>{faq.answer}</p><div className="support-actions">{faq.status !== 'PUBLISHED' && <button onClick={() => void setFaqStatus(faq,'PUBLISHED')}>Publish</button>}{faq.status !== 'DRAFT' && <button className="support-secondary" onClick={() => void setFaqStatus(faq,'DRAFT')}>Return to draft</button>}</div></article>)}</div>}</section></div>}
      {tab === 'settings' && activeWorkspace && <div className="support-two-col"><section className="support-card"><h2>Chatbot appearance</h2><form className="support-form" onSubmit={saveConfig}><label>Assistant name<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} required /></label><label>Welcome message<textarea rows={3} value={welcomeText} onChange={(e) => setWelcomeText(e.target.value)} maxLength={500} required /></label><label>Brand colour<input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} /></label><label>Allowed website domains<input value={allowedDomains} onChange={(e) => setAllowedDomains(e.target.value)} placeholder="example.com, www.example.com" /><small>Comma separated hostnames, without a scheme.</small></label><button disabled={busy}>Save chatbot settings</button>{configSaved && <span role="status">Settings saved.</span>}</form></section><section className="support-card"><h2>Website integration</h2><p>Your public workspace identifier</p><code>{activeWorkspace.publicId}</code><p>Add this snippet before the closing <code>&lt;/body&gt;</code> tag on an allowed website:</p><pre className="support-embed-code">{`<script src="https://roarinsightcorp.com/widget.js" data-workspace="${activeWorkspace.publicId}" async></script>`}</pre><p className="support-muted">This identifier is public. It does not contain your AI API key or workspace credentials.</p></section></div>}
    </>}
  </main>;
}
