const API_BASE = "";
const TOKEN_KEY = "lead-engine-auth-token";
const RESEARCH_STAGES = [
  "new",
  "collating_resources",
  "collating_completed",
  "searching_personnel",
  "searching_personnel_parameters",
  "search_completed",
  "record_parameters_complete",
  "categorizing_record",
  "category_completed",
  "analyzing_to_find_offers",
  "offers_found",
];
const STAGE_LABELS = {
  new: "New",
  collating_resources: "Collating resources",
  collating_completed: "Resources collated",
  searching_personnel: "Searching personnel",
  searching_personnel_parameters: "Personnel parameters",
  search_completed: "Search completed",
  record_parameters_complete: "Record parameters complete",
  categorizing_record: "Categorising record",
  category_completed: "Category complete",
  analyzing_to_find_offers: "Analysing for offers",
  offers_found: "Offers found",
};
const OUTREACH_LABELS = {
  not_started: "Not started",
  generating_cold_email: "Generating draft",
  cold_email_awaiting_approval: "Awaiting approval",
  email_approved: "Approved",
  email_sent: "Sent",
  awaiting_response: "Awaiting response",
  follow_up_is_due: "Follow-up due",
  follow_up_generated_awaiting_approval: "Follow-up review",
  follow_up_approved: "Follow-up approved",
  follow_up_email_sent: "Follow-up sent",
  closed: "Closed",
  suppressed: "Suppressed",
};

const state = {
  token: sessionStorage.getItem(TOKEN_KEY),
  user: null,
  profile: null,
  companies: [],
  gmailStatus: { connected: false, email: null },
  alerts: [],
  selectedCompanyId: null,
  detail: null,
  searchingDecisionMakers: false,
  currentPage: "dashboard",
  authMode: "login",
  mode: localStorage.getItem("lead-engine-mode") || "business",
  seekerProfile: null,
  toastTimer: null,
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function humanize(value) {
  return String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function initials(value) {
  return String(value || "?").trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function toast(message, isError = false) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.toggle("error", isError);
  element.classList.add("visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => element.classList.remove("visible"), 3600);
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set("Authorization", `Bearer ${state.token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error("Cannot reach the LeadsRein API. Check that the local app is running.");
  }
  if (response.status === 401 && state.token) {
    signOut(false);
    throw new Error("Your session expired. Please sign in again.");
  }
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const payload = await response.json();
      if (typeof payload.detail === "string") message = payload.detail;
      else if (Array.isArray(payload.detail)) message = payload.detail.map((item) => item.msg).join(" ");
    } catch { /* Keep the status message when the server does not return JSON. */ }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

function authHeaders() {
  return { Authorization: `Bearer ${state.token}` };
}

function setAuthMode(mode) {
  state.authMode = mode;
  $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.authMode === mode));
  const register = mode === "register";
  $("#auth-eyebrow").textContent = register ? "GET STARTED" : "WELCOME BACK";
  $("#auth-title").textContent = register ? "Create your workspace" : "Sign in to your workspace";
  $("#auth-subtitle").textContent = register
    ? "A private space for company research and thoughtful outreach."
    : "Pick up where your company research left off.";
  $("#auth-submit").innerHTML = register
    ? 'Create account <span aria-hidden="true">→</span>'
    : 'Sign in securely <span aria-hidden="true">→</span>';
  $("#password-hint").textContent = register
    ? "Use at least 12 characters for a stronger password."
    : "Use your account password to continue.";
  $('input[name="password"]', $("#auth-form")).setAttribute("autocomplete", register ? "new-password" : "current-password");
  $('input[name="password"]', $("#auth-form")).setAttribute("minlength", register ? "12" : "1");
  $("#auth-error").textContent = "";
}

async function submitAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const register = state.authMode === "register";
  $("#auth-error").textContent = "";
  const submit = $("#auth-submit");
  submit.disabled = true;
  submit.textContent = register ? "Creating workspace…" : "Signing in…";
  try {
    const result = await api(register ? "/auth/register" : "/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: values.get("email"),
        password: values.get("password"),
      }),
    });
    state.token = result.access_token;
    sessionStorage.setItem(TOKEN_KEY, state.token);
    form.reset();
    await bootstrap();
  } catch (error) {
    $("#auth-error").textContent = error.message;
  } finally {
    submit.disabled = false;
    setAuthMode(state.authMode);
  }
}

function showAuth() {
  $("#auth-screen").classList.remove("hidden");
  $("#app-screen").classList.add("hidden");
}

function showApp() {
  $("#auth-screen").classList.add("hidden");
  $("#app-screen").classList.remove("hidden");
}

function signOut(showMessage = true) {
  state.token = null;
  state.user = null;
  state.profile = null;
  state.companies = [];
  state.gmailStatus = { connected: false, email: null };
  state.alerts = [];
  state.selectedCompanyId = null;
  state.detail = null;
  sessionStorage.removeItem(TOKEN_KEY);
  showAuth();
  if (showMessage) toast("You have signed out.");
}

async function bootstrap() {
  try {
    const [me, companies] = await Promise.all([api("/me"), api("/companies")]);
    state.user = me;
    state.profile = me.profile;
    state.companies = companies;
    $("#user-email").textContent = me.email;
    $("#user-avatar").textContent = initials(me.profile?.business_name || me.email);
    $("#company-nav-count").textContent = companies.length;
    renderInboundAlias(me.inbound_alias);
    showApp();
    populateStatusFilter();
    renderDashboard();
    renderCompanies();
    await renderProfile();
    await loadSeekerProfile();
    openPage("dashboard");
    applyWorkspaceMode();
  } catch (error) {
    if (!state.token) showAuth();
    else {
      showAuth();
      $("#auth-error").textContent = error.message;
    }
  }
}

function renderInboundAlias(address) {
  const field = $("#inbound-alias");
  const copyButton = $('[data-action="copy-inbound-alias"]');
  if (!field || !copyButton) return;
  field.textContent = address || "Address unavailable";
  copyButton.disabled = !address;
}

function openPage(page) {
  if (state.mode === "seeker" && ["dashboard", "companies", "profile", "company-detail"].includes(page)) page = "seeker-profile";
  if (state.mode === "business" && ["seeker-profile", "applications"].includes(page)) page = "dashboard";
  state.currentPage = page;
  $$(".page").forEach((item) => item.classList.remove("active-page"));
  const target = $(`#${page}-page`);
  if (target) target.classList.add("active-page");
  $$(".nav-link").forEach((item) => item.classList.toggle("active", item.dataset.page === page));
  const titles = { dashboard: "Overview", companies: "Companies", gmail: "Job alerts", profile: "Business profile", "company-detail": "Company details", "seeker-profile": "Job seeker profile", applications: "Application drafts" };
  $("#page-title").textContent = titles[page] || "Overview";
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "gmail") loadGmailData();
  if (page === "applications") loadApplications();
}

function applyWorkspaceMode() {
  const seeker = state.mode === "seeker";
  $$("[data-mode]").forEach((button) => {
    const active = button.dataset.mode === state.mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  $$(".nav-link:not(.seeker-nav)").forEach((button) => button.classList.toggle("hidden", seeker));
  $$(".seeker-nav").forEach((button) => button.classList.toggle("hidden", !seeker));
  $('[data-action="new-company"]').classList.toggle("hidden", seeker);
  if (seeker && !["seeker-profile", "applications"].includes(state.currentPage)) openPage("seeker-profile");
  if (!seeker && ["seeker-profile", "applications"].includes(state.currentPage)) openPage("dashboard");
}

async function loadSeekerProfile() {
  const profile = await api("/me/job-seeker-profile");
  state.seekerProfile = profile;
  const form = $("#seeker-form");
  if (!form) return;
  for (const field of ["full_name", "contact_email", "phone", "location", "professional_summary", "cv_text"]) {
    $(`[name="${field}"]`, form).value = profile[field] || "";
  }
  $('[name="skills"]', form).value = (profile.skills || []).join("\n");
  $('[name="ai_processing_consent"]', form).checked = profile.ai_processing_consent;
  $('[name="auto_generate"]', form).checked = profile.auto_generate;
  $("#premium-status").textContent = profile.is_premium ? "included" : "premium only (not enabled for this account)";
}

async function saveSeekerProfile(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const file = values.get("cv_file");
  let cv_base64 = "";
  if (file?.size) {
    if (file.size > 5_000_000) return toast("CV file must be 5 MB or smaller.", true);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    cv_base64 = btoa(binary);
  }
  const submit = $('button[type="submit"]', form);
  submit.disabled = true;
  try {
    await api("/me/job-seeker-profile", { method: "PUT", body: JSON.stringify({
      full_name: values.get("full_name"), contact_email: values.get("contact_email"), phone: values.get("phone"),
      location: values.get("location"), professional_summary: values.get("professional_summary"),
      skills: String(values.get("skills") || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      cv_text: values.get("cv_text"), cv_base64, cv_filename: file?.name || state.seekerProfile?.cv_filename || "",
      ai_processing_consent: values.get("ai_processing_consent") === "on", auto_generate: values.get("auto_generate") === "on",
    }) });
    await loadSeekerProfile();
    $("#seeker-saved-note").textContent = "Saved to your private workspace.";
    toast("Job seeker profile saved.");
  } catch (error) { toast(error.message, true); }
  finally { submit.disabled = false; }
}

async function loadApplications() {
  const list = await api("/applications");
  $("#applications-list").innerHTML = list.length ? list.map((item) => {
    const m = item.materials;
    return `<article class="alert-card"><h3>${escapeHTML(item.job_title || "Job alert")} · ${escapeHTML(item.company_guess || "Company")}</h3><p class="source-note">Drafted ${escapeHTML(item.created_at)}</p><h4>Match analysis</h4><ul>${m.match_analysis.map((x) => `<li><strong>${escapeHTML(x.status)}:</strong> ${escapeHTML(x.requirement)}<br><small>Job: ${escapeHTML(x.job_evidence_quote)} ${x.cv_evidence_quote ? `· CV: ${escapeHTML(x.cv_evidence_quote)}` : ""}</small></li>`).join("")}</ul><h4>Cover letter</h4>${m.cover_letter_paragraphs.map((p) => `<p>${escapeHTML(p.text)}</p>`).join("")}<h4>Cold email · ${escapeHTML(m.cold_email_subject)}</h4><p>${escapeHTML(m.cold_email_body.text)}</p>${m.tailored_cv_sections?.length ? `<h4>Tailored CV (premium)</h4>${m.tailored_cv_sections.map((s) => `<strong>${escapeHTML(s.heading)}</strong><ul>${s.bullets.map((b) => `<li>${escapeHTML(b.text)}</li>`).join("")}</ul>`).join("")}` : ""}<details><summary>Evidence used</summary><pre>${escapeHTML(JSON.stringify({cover_letter:m.cover_letter_paragraphs.map(p=>({cv:p.cv_evidence_quotes,job:p.job_evidence_quotes})),cold_email:m.cold_email_body}, null, 2))}</pre></details></article>`;
  }).join("") : '<div class="empty-state">No application drafts yet. Generate one from a job alert.</div>';
}

function countContacts() {
  return state.companies.reduce((total, company) => total + (company.contacts_count || 0), 0);
}

async function hydrateCounts() {
  const details = await Promise.all(state.companies.map(async (company) => {
    try { return await api(`/companies/${encodeURIComponent(company.id)}`); }
    catch { return null; }
  }));
  let contacts = 0;
  let verified = 0;
  let drafts = 0;
  for (const detail of details) {
    if (!detail) continue;
    contacts += detail.contacts.length;
    verified += detail.contacts.filter((item) => item.verified && !item.do_not_contact).length;
    drafts += detail.drafts.filter((item) => item.status === "cold_email_awaiting_approval" || item.status === "follow_up_generated_awaiting_approval").length;
  }
  $("#metric-contacts").textContent = verified;
  $("#metric-drafts").textContent = drafts;
  return { contacts, verified, drafts };
}

function renderWorkflow(activeIndex = -1) {
  $("#workflow-stages").innerHTML = RESEARCH_STAGES.map((stage, index) => {
    const stateClass = index < activeIndex ? "stage-done" : index === activeIndex ? "stage-current" : "";
    const symbol = index < activeIndex ? "✓" : index + 1;
    return `<div class="workflow-stage ${stateClass}"><span class="stage-dot">${symbol}</span><span class="stage-label">${escapeHTML(STAGE_LABELS[stage])}</span></div>`;
  }).join("");
}

function renderDashboard() {
  const researchActive = state.companies.filter((company) => company.research_status !== "new" && company.research_status !== "offers_found").length;
  $("#metric-companies").textContent = state.companies.length;
  $("#metric-research").textContent = researchActive;
  $("#company-nav-count").textContent = state.companies.length;
  const recent = state.companies.slice(0, 5);
  $("#recent-companies").innerHTML = recent.length
    ? recent.map((company) => `
      <div class="company-row" role="button" tabindex="0" data-open-company="${escapeHTML(company.id)}">
        <span class="company-monogram">${escapeHTML(initials(company.name))}</span>
        <span class="company-row-info"><strong class="company-row-name">${escapeHTML(company.name)}</strong><small class="company-row-sub">${escapeHTML(company.industry || company.category || "Industry not categorised")}</small></span>
        <span class="status-chip status-${escapeHTML(company.research_status)}">${escapeHTML(STAGE_LABELS[company.research_status] || humanize(company.research_status))}</span>
      </div>`).join("")
    : `<div class="empty-state"><span class="empty-symbol">▦</span><h3>Your pipeline starts here</h3><p>Add a company from a public hiring signal or another source you have permission to use.</p><button class="button button-primary button-small" type="button" data-action="new-company">Add first company</button></div>`;
  const latestStatus = recent[0] ? RESEARCH_STAGES.indexOf(recent[0].research_status) : -1;
  renderWorkflow(latestStatus);
  hydrateCounts().catch((error) => toast(error.message, true));
}

function populateStatusFilter() {
  const filter = $("#status-filter");
  const selected = filter.value;
  filter.innerHTML = '<option value="">All research stages</option>' + RESEARCH_STAGES.map((stage) => `<option value="${stage}">${escapeHTML(STAGE_LABELS[stage])}</option>`).join("");
  filter.value = selected;
}

function filteredCompanies() {
  const query = $("#company-search").value.trim().toLowerCase();
  const statusFilter = $("#status-filter").value;
  return state.companies.filter((company) => {
    const haystack = [company.name, company.industry, company.category, company.summary, company.hiring_signal, ...(company.tags || [])].join(" ").toLowerCase();
    return (!query || haystack.includes(query)) && (!statusFilter || company.research_status === statusFilter);
  });
}

function renderCompanies() {
  const companies = filteredCompanies();
  $("#company-result-count").textContent = `${companies.length} ${companies.length === 1 ? "company" : "companies"}`;
  $("#companies-grid").innerHTML = companies.length
    ? companies.map((company) => `
      <article class="company-card" data-open-company="${escapeHTML(company.id)}" tabindex="0">
        <div class="company-card-top"><div class="company-card-title"><span class="company-monogram">${escapeHTML(initials(company.name))}</span><div><h3>${escapeHTML(company.name)}</h3><p class="company-industry">${escapeHTML(company.industry || company.category || "Industry not categorised")}</p></div></div><span class="status-chip status-${escapeHTML(company.research_status)}">${escapeHTML(STAGE_LABELS[company.research_status] || humanize(company.research_status))}</span></div>
        <p class="company-card-summary">${escapeHTML(company.summary || company.hiring_signal || "Add company context and hiring signals as your research progresses.")}</p>
        <div class="tag-list">${(company.tags || []).slice(0, 4).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("")}</div>
        <div class="company-card-footer"><small>${company.website ? escapeHTML(new URL(company.website).hostname) : "Website not added"}</small><button type="button" data-open-company="${escapeHTML(company.id)}">Open research →</button></div>
      </article>`).join("")
    : `<div class="empty-state"><span class="empty-symbol">⌕</span><h3>${state.companies.length ? "No matching companies" : "No companies yet"}</h3><p>${state.companies.length ? "Try a different search or research-stage filter." : "Start with a company you've identified from a hiring alert or public source."}</p>${state.companies.length ? "" : '<button type="button" class="button button-primary button-small" data-action="new-company">Add a company</button>'}</div>`;
}

function splitTags(value) {
  return value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 30);
}

function openCompanyModal() {
  delete $("#company-form").dataset.editId;
  $("#company-modal-title").textContent = "New company";
  $("#company-form").reset();
  $("#company-error").textContent = "";
  $("#company-modal").classList.remove("hidden");
  $('input[name="name"]', $("#company-form")).focus();
}

function closeCompanyModal() {
  $("#company-modal").classList.add("hidden");
  delete $("#company-form").dataset.editId;
  $("#company-modal-title").textContent = "New company";
}

async function submitCompany(event) {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const payload = {
    name: values.get("name"),
    website: values.get("website") || "",
    industry: values.get("industry") || "",
    category: values.get("category") || "",
    tags: splitTags(values.get("tags") || ""),
    hiring_signal: values.get("hiring_signal") || "",
    summary: values.get("summary") || "",
    source_url: values.get("source_url") || null,
  };
  $("#company-error").textContent = "";
  try {
    const company = await api("/companies", { method: "POST", body: JSON.stringify(payload) });
    state.companies.unshift(company);
    closeCompanyModal();
    $("#company-nav-count").textContent = state.companies.length;
    renderDashboard();
    renderCompanies();
    toast(`${company.name} added to your research pipeline.`);
    await openCompany(company.id);
  } catch (error) {
    $("#company-error").textContent = error.message;
  }
}

async function openCompany(companyId) {
  state.selectedCompanyId = companyId;
  try {
    state.detail = await api(`/companies/${encodeURIComponent(companyId)}`);
    renderCompanyDetail();
    openPage("company-detail");
  } catch (error) {
    toast(error.message, true);
  }
}

function renderResearchDetails(current) {
  const index = RESEARCH_STAGES.indexOf(current);
  const next = RESEARCH_STAGES[index + 1];
  return `
    <div class="research-current"><span class="step-number">${String(index + 1).padStart(2, "0")}</span><div><strong>${escapeHTML(STAGE_LABELS[current] || humanize(current))}</strong><small>${next ? `Next: ${escapeHTML(STAGE_LABELS[next])}` : "Research stages complete"}</small></div></div>
    <button class="button button-primary button-small research-next" type="button" data-action="advance-research" ${next ? "" : "disabled"}>${next ? `Move to ${escapeHTML(STAGE_LABELS[next])} →` : "Research complete"}</button>
    <div class="detail-stage-list">${RESEARCH_STAGES.map((stage, stageIndex) => `<div class="detail-stage-item ${stageIndex < index ? "done" : ""} ${stageIndex === index ? "current" : ""}"><span>${stageIndex < index ? "✓" : stageIndex + 1}</span>${escapeHTML(STAGE_LABELS[stage])}</div>`).join("")}</div>`;
}

function renderContacts(contacts) {
  if (!contacts.length) return '<div class="empty-inline">No contact records yet. Add a public, sourced business contact below.</div>';
  return contacts.map((contact) => `
    <article class="contact-card">
      <div class="contact-card-top"><div><strong class="contact-name">${escapeHTML(contact.full_name || contact.role || "Business contact")}</strong><a class="contact-email" href="mailto:${escapeHTML(contact.email)}">${escapeHTML(contact.email)}</a><span class="contact-role">${escapeHTML(contact.role || humanize(contact.source_type))}</span></div>${contact.do_not_contact ? '<span class="suppressed-chip">Suppressed</span>' : contact.verified ? '<span class="verified-chip">Verified</span>' : '<span class="status-chip">Unverified</span>'}</div>
      <a class="contact-source" href="${escapeHTML(contact.source_url)}" target="_blank" rel="noopener noreferrer">↗ View contact source</a>
      <div class="contact-actions">${!contact.verified && !contact.do_not_contact ? `<button class="button-tiny" type="button" data-action="verify-contact" data-contact-id="${escapeHTML(contact.id)}">Mark verified</button>` : ""}${!contact.do_not_contact ? `<button class="button-tiny danger" type="button" data-action="suppress-contact" data-contact-id="${escapeHTML(contact.id)}">Do not contact</button>` : ""}${contact.verified && !contact.do_not_contact ? `<button class="button-tiny" type="button" data-action="generate-draft" data-contact-id="${escapeHTML(contact.id)}">Generate draft</button>` : ""}</div>
    </article>`).join("");
}

function renderDecisionMakerSources(sources) {
  if (!sources.length) {
    return '<div class="empty-inline">No public decision-maker sources yet. Run a search to find cited company and leadership pages.</div>';
  }
  return sources.map((source) => `
    <article class="decision-source-card">
      <div class="contact-card-top"><div><strong class="contact-name">${escapeHTML(source.candidate_name || source.source_title)}</strong>${source.candidate_role ? `<span class="contact-role">${escapeHTML(source.candidate_role)}</span>` : ""}</div><span class="status-chip">${source.contact_id ? "Contact added" : "Needs review"}</span></div>
      ${source.candidate_name ? `<p class="decision-source-title">${escapeHTML(source.source_title)}</p>` : ""}
      <p class="decision-source-snippet">${escapeHTML(source.snippet || "No search snippet was provided.")}</p>
      ${source.public_email ? `<a class="contact-email" href="mailto:${escapeHTML(source.public_email)}">${escapeHTML(source.public_email)}</a>` : ""}
      <a class="contact-source" href="${escapeHTML(source.source_url)}" target="_blank" rel="noopener noreferrer">↗ Review source page</a>
      ${source.public_email && !source.contact_id ? `<div class="contact-actions"><button class="button-tiny" type="button" data-action="attach-decision-maker" data-source-id="${escapeHTML(source.id)}">Add published email to contacts</button></div>` : ""}
    </article>`).join("");
}

function renderResearchFacts(facts) {
  if (!facts.length) return '<div class="empty-inline">No sourced public company channels yet.</div>';
  const labels = {
    hr_recruiting: "HR / Recruiting",
    careers: "Careers",
    support: "Support",
    general_public: "General / Public",
    other_public: "Public email",
    company_public_phone: "Company phone",
    official_website_candidate: "Website",
  };
  return facts.map((fact) => `
    <article class="decision-source-card">
      <div class="contact-card-top"><div><strong class="contact-name">${escapeHTML(labels[fact.label] || humanize(fact.kind))}</strong><span class="contact-role">${escapeHTML(humanize(fact.confidence))} confidence</span></div></div>
      <strong class="research-fact-value">${escapeHTML(fact.value)}</strong>
      <a class="contact-source" href="${escapeHTML(fact.source_url)}" target="_blank" rel="noopener noreferrer">↗ ${escapeHTML(fact.source_title || "Review source")}</a>
    </article>`).join("");
}

function renderCompanyPeople(people) {
  if (!people.length) return '<div class="empty-inline">No publicly associated people found yet.</div>';
  return people.map((person) => `
    <article class="decision-source-card">
      <div class="contact-card-top"><div><strong class="contact-name">${escapeHTML(person.full_name)}</strong><span class="contact-role">${escapeHTML(person.role)} · ${escapeHTML(humanize(person.category))}</span></div><span class="status-chip">${escapeHTML(humanize(person.confidence))}</span></div>
      <a class="contact-source" href="${escapeHTML(person.source_url)}" target="_blank" rel="noopener noreferrer">↗ ${escapeHTML(person.source_title || "Review source")}</a>
    </article>`).join("");
}

function renderDrafts(drafts, contacts) {
  if (!drafts.length) return '<div class="empty-inline">No outreach drafts yet. Verify a contact and create a draft for review.</div>';
  return drafts.map((draft) => {
    const contact = contacts.find((item) => item.id === draft.contact_id);
    const pending = draft.status === "cold_email_awaiting_approval";
    const suppressed = contact?.do_not_contact || draft.status === "suppressed";
    return `
      <article class="draft-card">
        <div class="draft-card-top"><div class="draft-contact">To ${escapeHTML(contact?.full_name || contact?.email || "contact")} · ${escapeHTML(contact?.email || "")}</div><span class="status-chip status-${escapeHTML(draft.status)}">${escapeHTML(OUTREACH_LABELS[draft.status] || humanize(draft.status))}</span></div>
        <p class="draft-subject">${escapeHTML(draft.subject)}</p>
        <p class="draft-body">${escapeHTML(draft.body)}</p>
        ${pending && !suppressed ? `<div class="draft-actions"><button type="button" class="button-tiny" data-action="approve-draft" data-draft-id="${escapeHTML(draft.id)}">Approve draft</button></div>` : ""}
        ${draft.status === "email_approved" ? '<p class="draft-note"><span>✓</span> Approved by you. Sending is not connected in this MVP.</p>' : ""}
        ${suppressed ? '<p class="draft-note"><span>!</span> This contact is suppressed. Do not send this message.</p>' : ""}
      </article>`;
  }).join("");
}

function renderCompanyDetail() {
  const detail = state.detail;
  if (!detail) return;
  const company = detail.company;
  const index = RESEARCH_STAGES.indexOf(company.research_status);
  $("#company-detail-content").innerHTML = `
    <div class="detail-heading">
      <div class="detail-title"><span class="company-monogram">${escapeHTML(initials(company.name))}</span><div><h1>${escapeHTML(company.name)}</h1><p>${escapeHTML(company.industry || company.category || "Industry not categorised")}${company.website ? ` · <a href="${escapeHTML(company.website)}" target="_blank" rel="noopener noreferrer">${escapeHTML(new URL(company.website).hostname)} ↗</a>` : ""}</p></div></div>
      <span class="status-chip status-${escapeHTML(company.research_status)}">${escapeHTML(STAGE_LABELS[company.research_status] || humanize(company.research_status))}</span>
    </div>
    <div class="detail-columns">
      <div class="detail-main-column">
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Company intelligence</h2><p>Facts and context gathered from your sources</p></div><button class="button button-quiet button-small" type="button" data-action="edit-company">Edit details</button></div>
          <div class="company-facts">
            <div class="company-fact"><small>Industry</small><strong>${escapeHTML(company.industry || "Not set")}</strong></div>
            <div class="company-fact"><small>Category</small><strong>${escapeHTML(company.category || "Not categorised")}</strong></div>
            <div class="company-fact"><small>Website</small>${company.website ? `<a href="${escapeHTML(company.website)}" target="_blank" rel="noopener noreferrer">${escapeHTML(new URL(company.website).hostname)} ↗</a>` : "<strong>Not added</strong>"}</div>
            <div class="company-fact"><small>Research source</small>${company.source_url ? `<a href="${escapeHTML(company.source_url)}" target="_blank" rel="noopener noreferrer">View source ↗</a>` : "<strong>Not added</strong>"}</div>
          </div>
          ${company.hiring_signal ? `<p class="company-notes"><strong>Hiring signal</strong><br>${escapeHTML(company.hiring_signal)}</p>` : ""}
          ${company.summary ? `<p class="company-notes"><strong>Company notes</strong><br>${escapeHTML(company.summary)}</p>` : ""}
          <div class="tag-list detail-tags">${(company.tags || []).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join("") || '<span class="field-help">No tags added yet.</span>'}</div>
        </section>
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Employer research</h2><p>Find sourced company channels, leadership, and publicly associated staff</p></div><button class="button button-secondary button-small" type="button" data-action="search-decision-makers" ${state.searchingDecisionMakers ? "disabled" : ""}>${state.searchingDecisionMakers ? "Researching…" : "Research company"}</button></div>
          ${detail.research_job ? `<p class="source-note">Automatic research: ${escapeHTML(humanize(detail.research_job.status))}${detail.research_job.last_error ? ` · ${escapeHTML(detail.research_job.last_error)}` : ""}</p>` : ""}
          <p class="source-note">Search sends this company's name, website domain, and hiring signal to Brave. When Gemini is configured, up to 30 result titles and snippets are also sent to Gemini to extract named people and roles. Findings remain source-linked candidates with confidence labels. No personal addresses are guessed, and LinkedIn pages are not scraped.</p>
          <h3 class="research-subheading">Public contact channels</h3>
          <div class="decision-source-list">${renderResearchFacts(detail.research_facts || [])}</div>
          <h3 class="research-subheading">Leadership and associated people</h3>
          <div class="decision-source-list">${renderCompanyPeople(detail.company_people || [])}</div>
          <h3 class="research-subheading">Research source pages</h3>
          <div class="decision-source-list">${renderDecisionMakerSources(detail.decision_maker_sources || [])}</div>
        </section>
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Contacts</h2><p>Use a public or otherwise authorised business source</p></div><button class="button button-secondary button-small" type="button" data-action="toggle-contact-form">＋ Add contact</button></div>
          <div class="contact-list">${renderContacts(detail.contacts)}</div>
          <form id="contact-form" class="inline-form hidden">
            <div class="two-fields"><label>Contact name<input name="full_name" maxlength="200" placeholder="Optional"></label><label>Role or department<input name="role" maxlength="150" placeholder="e.g. Operations"></label></div>
            <div class="two-fields"><label>Business email<input name="email" type="email" required placeholder="team@company.com"></label><label>Source type<select name="source_type"><option value="public_business_contact">Public business contact</option><option value="user_provided">Provided by me</option><option value="authorized_provider">Authorised data provider</option></select></label></div>
            <label>HTTPS source URL<input name="source_url" type="url" required placeholder="https://company.com/contact"></label>
            <p class="source-note">Only record contacts you are authorised to use. Check the source before marking the record verified. Do not add guessed personal addresses.</p>
            <p class="form-error" id="contact-error"></p>
            <div class="contact-actions"><button class="button button-tiny" type="button" data-action="cancel-contact">Cancel</button><button class="button button-primary button-small" type="submit">Save contact</button></div>
          </form>
        </section>
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Outreach drafts</h2><p>Review and approve before any sending</p></div><span class="workflow-tag">${detail.drafts.length} ${detail.drafts.length === 1 ? "DRAFT" : "DRAFTS"}</span></div><div class="draft-list">${renderDrafts(detail.drafts, detail.contacts)}</div></section>
      </div>
      <aside class="detail-side-column">
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Research progress</h2><p>Move forward when each stage is complete</p></div></div>${renderResearchDetails(company.research_status)}</section>
        <section class="panel detail-panel"><div class="panel-heading"><div><h2>Outreach guardrails</h2><p>Keep your process responsible</p></div></div>
          <div class="truth-rule"><span>✓</span><span>Contact source must be recorded</span></div><div class="truth-rule"><span>✓</span><span>Verify before generating a draft</span></div><div class="truth-rule"><span>✓</span><span>Every draft needs your approval</span></div><div class="truth-rule"><span>✓</span><span>Suppressed contacts cannot be approved</span></div>
          <div class="integration-note"><span>i</span><p>Drafts can be prepared automatically after you verify a contact when enabled. Approval stays manual, and approval does not send email.</p></div>
        </section>
      </aside>
    </div>`;
  $("#company-nav-count").textContent = state.companies.length;
}

function renderGmailStatus() {
  const status = state.gmailStatus;
  const badge = $("#gmail-connection-status");
  const importButton = $("#gmail-import-button");
  badge.classList.toggle("connected", status.connected);
  badge.textContent = status.connected ? `Connected · ${status.email}` : "Not connected";
  $("#gmail-connect-title").textContent = status.connected ? "Gmail connected" : "Connect a Gmail account";
  $("#gmail-connect-description").textContent = status.connected
    ? "Read-only access is active. Searches run only when you request an import; the app cannot send, delete, or change your messages."
    : "Use a targeted Gmail read-only search as an alternative to forwarding alerts. This integration cannot send, delete, or change messages.";
  $("#gmail-connect-button").classList.toggle("hidden", status.connected);
  $("#gmail-disconnect-button").classList.toggle("hidden", !status.connected);
  importButton.disabled = !status.connected;
}

function renderAlertCard(alert) {
  const companies = alert.companies || [];
  const companyNames = companies.map((company) => company.name).filter(Boolean);
  const companyGuess = companyNames[0] || alert.company_guess || "";
  const completed = alert.status === "collated_completed" || alert.status === "added";
  const statusLabel = {
    added: "Company records linked",
    collated_completed: "Company details collated",
    dismissed: "Dismissed",
    unresolved: "Company not detected",
  }[alert.status] || humanize(alert.status);
  const candidateLinks = (alert.website_candidates || []).map((candidate) => {
    const label = candidate.label || new URL(candidate.url).hostname;
    return `<a href="${escapeHTML(candidate.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(candidate.url)}">↗ ${escapeHTML(label)}</a>`;
  }).join("");
  const companyLinks = companies.map((company) => `
    <button class="alert-added-link" type="button" data-open-company="${escapeHTML(company.id)}">
      ${escapeHTML(company.name)} · ${escapeHTML(STAGE_LABELS[company.research_status] || humanize(company.research_status))}
    </button>`).join("");
  const jobCards = (alert.jobs || []).map((job) => `
    <div class="linkedin-job-row">
      <div><strong>${escapeHTML(job.job_title)}</strong><span>${escapeHTML(job.company_name)}${job.location ? ` · ${escapeHTML(job.location)}` : ""}</span></div>
      <a href="${escapeHTML(job.source_url)}" target="_blank" rel="noopener noreferrer">LinkedIn listing ↗</a>
    </div>`).join("");
  return `
    <article class="alert-card ${completed ? "alert-reviewed" : ""}">
      <div class="alert-card-heading">
        <div class="alert-meta"><span class="company-monogram">${escapeHTML(initials(companyGuess || alert.sender || alert.subject))}</span><div><span>${escapeHTML(alert.sender || (alert.source_type === "email_forward" ? "Forwarded email" : "Gmail message"))}</span><p>${escapeHTML(alert.received_at || "Date not available")}</p></div></div>
        <span class="status-chip ${completed ? "status-closed" : "status-new"}">${escapeHTML(statusLabel)}</span>
      </div>
      <h3>${escapeHTML(alert.subject || "Job alert")}</h3>
      <div class="company-facts">
        <div class="company-fact"><small>Extracted companies</small><strong>${escapeHTML(companyNames.join(", ") || "No confident company match")}</strong></div>
        <div class="company-fact"><small>${alert.jobs?.length ? `Job listings found (${alert.jobs.length})` : "Extracted role"}</small><strong>${escapeHTML(alert.job_title || "Not present in the message")}</strong></div>
        ${alert.location ? `<div class="company-fact"><small>Location</small><strong>${escapeHTML(alert.location)}</strong></div>` : ""}
      </div>
      ${jobCards ? `<div class="linkedin-job-list">${jobCards}</div>` : ""}
      ${alert.body_excerpt ? `<p class="alert-summary">${escapeHTML(alert.body_excerpt)}</p>` : ""}
      ${companyLinks ? `<div class="alert-card-actions">${companyLinks}</div>` : `<p class="alert-review-help">No company record was created because the message did not contain a confident company name. It is marked unresolved; no manual company entry is required.</p>`}
      ${state.mode === "seeker" && companies.length ? `<div class="alert-card-actions"><button class="button button-primary button-small" type="button" data-action="generate-application" data-alert-id="${escapeHTML(alert.id)}">${alert.jobs?.length > 1 ? "Draft for primary job" : "Generate application drafts"}</button></div>` : ""}
      ${candidateLinks ? `<div class="alert-link-list"><strong class="source-note">Website links found in the message (candidates, not verified official sites):</strong>${candidateLinks}</div>` : ""}
      ${alert.status === "unresolved" ? `<div class="alert-card-actions"><button class="button-tiny danger" type="button" data-action="dismiss-alert" data-alert-id="${escapeHTML(alert.id)}">Dismiss alert</button></div>` : ""}
    </article>`;
}

async function loadGmailData() {
  try {
    const [status, alerts] = await Promise.all([
      api("/integrations/gmail/status"),
      api("/integrations/gmail/alerts"),
    ]);
    state.gmailStatus = status;
    state.alerts = alerts;
    $("#alert-nav-count").textContent = alerts.length;
    $("#seeker-alert-nav-count").textContent = alerts.length;
    renderGmailStatus();
    $("#alert-nav-count").textContent = alerts.filter((alert) => alert.status === "unresolved").length;
    $("#gmail-alert-list").innerHTML = alerts.length
      ? alerts.map(renderAlertCard).join("")
      : `<div class="panel empty-state gmail-empty"><span class="empty-symbol">✉</span><h3>No job alerts captured yet</h3><p>Forward an alert to your private address, or connect Gmail and import a targeted batch.</p></div>`;
  } catch (error) {
    $("#gmail-import-error").textContent = error.message;
    toast(error.message, true);
  }
}

async function reloadCompanies() {
  state.companies = await api("/companies");
  $("#company-nav-count").textContent = state.companies.length;
  renderDashboard();
  renderCompanies();
  if (state.selectedCompanyId) {
    state.detail = await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}`);
    renderCompanyDetail();
  }
}

async function refreshSelectedCompany() {
  state.detail = await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}`);
  const index = state.companies.findIndex((company) => company.id === state.selectedCompanyId);
  if (index >= 0) state.companies[index] = state.detail.company;
  renderCompanyDetail();
  renderCompanies();
  renderDashboard();
}

async function saveProfile(event) {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const button = $('button[type="submit"]', event.currentTarget);
  button.disabled = true;
  try {
    const profile = await api("/me/profile", {
      method: "PUT",
      body: JSON.stringify({
        business_name: values.get("business_name"),
        truth_document: values.get("truth_document"),
        verified_capabilities: String(values.get("verified_capabilities") || "").split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
      }),
    });
    state.profile = profile;
    state.user.profile = profile;
    $("#user-avatar").textContent = initials(profile.business_name || state.user.email);
    $("#profile-saved-note").textContent = "Saved just now · Drafts will use these verified capabilities.";
    toast("Business profile saved.");
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function renderProfile() {
  if (!state.profile) return;
  const form = $("#profile-form");
  $('input[name="business_name"]', form).value = state.profile.business_name || "";
  $('textarea[name="truth_document"]', form).value = state.profile.truth_document || "";
  $('textarea[name="verified_capabilities"]', form).value = (state.profile.verified_capabilities || []).join("\n");
  const complete = Boolean(state.profile.business_name && state.profile.truth_document && state.profile.verified_capabilities?.length);
  $("#profile-saved-note").textContent = complete ? "Profile saved · Drafts only use your listed capabilities." : "Complete this profile before generating outreach drafts.";
}

async function submitContact(event) {
  event.preventDefault();
  const form = event.target;
  const values = new FormData(form);
  $("#contact-error").textContent = "";
  try {
    await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/contacts`, {
      method: "POST",
      body: JSON.stringify({
        full_name: values.get("full_name") || "",
        role: values.get("role") || "",
        email: values.get("email"),
        source_url: values.get("source_url"),
        source_type: values.get("source_type"),
      }),
    });
    await refreshSelectedCompany();
    toast("Contact saved. Verify it against the source before drafting.");
  } catch (error) {
    $("#contact-error").textContent = error.message;
  }
}

async function searchDecisionMakers() {
  const companyId = state.selectedCompanyId;
  if (!companyId || state.searchingDecisionMakers) return;
  state.searchingDecisionMakers = true;
  renderCompanyDetail();
  try {
    const result = await api(`/companies/${encodeURIComponent(companyId)}/decision-maker-sources/search`, { method: "POST" });
    if (state.selectedCompanyId === companyId) {
      await refreshSelectedCompany();
      toast(`Researched ${result.sources_found} source pages; saved ${result.facts_saved} company facts and ${result.people_saved} people from ${result.queries_run} searches. Check the evidence and confidence labels.`);
    }
  } catch (error) {
    toast(error.message, true);
  } finally {
    state.searchingDecisionMakers = false;
    if (state.selectedCompanyId === companyId) renderCompanyDetail();
  }
}

async function connectGmail() {
  try {
    const result = await api("/integrations/gmail/connect", { method: "POST" });
    window.location.assign(result.authorization_url);
  } catch (error) {
    toast(error.message, true);
  }
}

async function disconnectGmail() {
  if (!window.confirm("Remove the saved Gmail connection from this workspace? This does not revoke the app in your Google account settings.")) return;
  try {
    await api("/integrations/gmail", { method: "DELETE" });
    await loadGmailData();
    toast("Gmail connection removed from this workspace.");
  } catch (error) { toast(error.message, true); }
}

async function importGmailAlerts(event) {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const button = $("#gmail-import-button");
  $("#gmail-import-error").textContent = "";
  button.disabled = true;
  button.textContent = "Searching Gmail…";
  try {
    const result = await api("/integrations/gmail/import", {
      method: "POST",
      body: JSON.stringify({
        query: values.get("query"),
        max_results: Number(values.get("max_results")),
      }),
    });
    await loadGmailData();
    toast(`Matched ${result.matched} messages; saved ${result.opportunities_saved || 0} job listings, created ${result.companies_created} new companies, and linked ${result.companies_linked} records across ${result.alerts_collated} alerts${result.alerts_enriched ? `; improved ${result.alerts_enriched} existing alerts` : ""}${result.unresolved ? `; ${result.unresolved} unresolved` : ""}${result.skipped ? `; skipped ${result.skipped} already-current messages` : ""}.`);
  } catch (error) {
    $("#gmail-import-error").textContent = error.message;
  } finally {
    button.textContent = "Import matching alerts →";
    button.disabled = !state.gmailStatus.connected;
  }
}

async function advanceResearch() {
  const index = RESEARCH_STAGES.indexOf(state.detail.company.research_status);
  const next = RESEARCH_STAGES[index + 1];
  if (!next) return;
  try {
    await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/research-status?research_status=${encodeURIComponent(next)}`, { method: "POST" });
    await refreshSelectedCompany();
    toast(`Research moved to ${STAGE_LABELS[next]}.`);
  } catch (error) { toast(error.message, true); }
}

async function editCompany() {
  if (!state.detail?.company) return;
  const company = state.detail.company;
  const form = $("#company-form");
  form.reset();
  const fields = ["name", "website", "industry", "category", "summary", "hiring_signal", "source_url"];
  for (const field of fields) $(`[name="${field}"]`, form).value = company[field] || "";
  $('[name="tags"]', form).value = (company.tags || []).join(", ");
  $("#company-modal-title").textContent = "Edit company details";
  $("#company-error").textContent = "";
  form.dataset.editId = company.id;
  $("#company-modal").classList.remove("hidden");
  $('input[name="name"]', form).focus();
}

async function submitEditCompany(event) {
  const companyId = event.currentTarget.dataset.editId;
  if (!companyId) return submitCompany(event);
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const payload = {
    name: values.get("name"),
    website: values.get("website") || "",
    industry: values.get("industry") || "",
    category: values.get("category") || "",
    tags: splitTags(values.get("tags") || ""),
    hiring_signal: values.get("hiring_signal") || "",
    summary: values.get("summary") || "",
    source_url: values.get("source_url") || null,
  };
  $("#company-error").textContent = "";
  try {
    await api(`/companies/${encodeURIComponent(companyId)}`, { method: "PATCH", body: JSON.stringify(payload) });
    delete event.currentTarget.dataset.editId;
    $("#company-modal-title").textContent = "New company";
    closeCompanyModal();
    await reloadCompanies();
    toast("Company details updated.");
  } catch (error) { $("#company-error").textContent = error.message; }
}

async function handleAction(button) {
  const action = button.dataset.action;
  try {
    if (action === "copy-inbound-alias") {
      const address = $("#inbound-alias").textContent;
      if (!address || address === "Address unavailable") return;
      await navigator.clipboard.writeText(address);
      toast("Forwarding address copied.");
      return;
    }
    if (action === "logout") return signOut();
    if (action === "connect-gmail") return connectGmail();
    if (action === "disconnect-gmail") return disconnectGmail();
    if (action === "refresh-alerts") return loadGmailData();
    if (action === "refresh-applications") return loadApplications();
    if (action === "generate-application") {
      button.disabled = true;
      const result = await api(`/job-alerts/${encodeURIComponent(button.dataset.alertId)}/generate-application`, { method: "POST" });
      toast("Application drafts generated for review.");
      await loadApplications();
      openPage("applications");
      return result;
    }
    if (action === "dismiss-alert") {
      await api(`/integrations/gmail/alerts/${encodeURIComponent(button.dataset.alertId)}/dismiss`, { method: "POST" });
      await loadGmailData();
      toast("Alert dismissed.");
      return;
    }
    if (action === "new-company") return openCompanyModal();
    if (action === "close-company-modal") {
      delete $("#company-form").dataset.editId;
      $("#company-modal-title").textContent = "New company";
      return closeCompanyModal();
    }
    if (action === "back-companies") {
      state.selectedCompanyId = null;
      state.detail = null;
      return openPage("companies");
    }
    if (action === "advance-research") return advanceResearch();
    if (action === "edit-company") return editCompany();
    if (action === "search-decision-makers") return searchDecisionMakers();
    if (action === "attach-decision-maker") {
      await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/decision-maker-sources/${encodeURIComponent(button.dataset.sourceId)}/contact`, { method: "POST" });
      await refreshSelectedCompany();
      toast("Published company contact added as unverified. Review the source before drafting.");
      return;
    }
    if (action === "toggle-contact-form") {
      const form = $("#contact-form");
      form.classList.toggle("hidden");
      if (!form.classList.contains("hidden")) $('input[name="email"]', form).focus();
      return;
    }
    if (action === "cancel-contact") {
      $("#contact-form").classList.add("hidden");
      $("#contact-form").reset();
      return;
    }
    if (action === "verify-contact") {
      await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/contacts/${encodeURIComponent(button.dataset.contactId)}/verify`, { method: "POST" });
      await refreshSelectedCompany();
      toast("Contact marked verified. You can now prepare a draft.");
      return;
    }
    if (action === "suppress-contact") {
      if (!window.confirm("Suppress this contact from outreach? Existing drafts will also be marked suppressed.")) return;
      await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/contacts/${encodeURIComponent(button.dataset.contactId)}/suppress`, { method: "POST" });
      await refreshSelectedCompany();
      toast("Contact suppressed. No outreach should be sent.");
      return;
    }
    if (action === "generate-draft") {
      await api(`/companies/${encodeURIComponent(state.selectedCompanyId)}/contacts/${encodeURIComponent(button.dataset.contactId)}/drafts`, { method: "POST" });
      await refreshSelectedCompany();
      toast("Draft created. Review it carefully before approval.");
      return;
    }
    if (action === "approve-draft") {
      if (!window.confirm("Approve this draft? Approval records your review; it does not send an email.")) return;
      await api(`/drafts/${encodeURIComponent(button.dataset.draftId)}/approve`, { method: "POST" });
      await refreshSelectedCompany();
      toast("Draft approved. No email was sent.");
    }
  } catch (error) {
    toast(error.message, true);
  }
}

document.addEventListener("click", (event) => {
  const modeButton = event.target.closest("[data-mode]");
  if (modeButton) {
    state.mode = modeButton.dataset.mode;
    localStorage.setItem("lead-engine-mode", state.mode);
    applyWorkspaceMode();
    return;
  }
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    const page = pageButton.dataset.page;
    if (page) {
      state.selectedCompanyId = null;
      state.detail = null;
      openPage(page);
    }
    return;
  }
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    handleAction(actionButton);
    return;
  }
  const companyTarget = event.target.closest("[data-open-company]");
  if (companyTarget) openCompany(companyTarget.dataset.openCompany);
});

document.addEventListener("keydown", (event) => {
  const companyTarget = event.target.closest("[data-open-company]");
  if (companyTarget && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openCompany(companyTarget.dataset.openCompany);
  }
  if (event.key === "Escape") closeCompanyModal();
});

$$(".auth-tab").forEach((tab) => tab.addEventListener("click", () => setAuthMode(tab.dataset.authMode)));
$("#auth-form").addEventListener("submit", submitAuth);
$("#company-form").addEventListener("submit", submitEditCompany);
$("#profile-form").addEventListener("submit", saveProfile);
$("#seeker-form").addEventListener("submit", saveSeekerProfile);
$("#gmail-import-form").addEventListener("submit", importGmailAlerts);
$("#company-search").addEventListener("input", renderCompanies);
$("#status-filter").addEventListener("change", renderCompanies);
$("#company-modal").addEventListener("click", (event) => {
  if (event.target === $("#company-modal")) closeCompanyModal();
});

document.addEventListener("submit", (event) => {
  if (event.target.id === "contact-form") submitContact(event);
});

if (state.token) {
  bootstrap().then(() => {
    const gmailState = new URLSearchParams(window.location.search).get("gmail");
    if (gmailState === "connected") {
      toast("Gmail connected with read-only access.");
      window.history.replaceState(null, "", window.location.pathname);
      openPage("gmail");
    } else if (gmailState === "denied") {
      toast("Gmail consent was cancelled; no inbox was connected.", true);
      window.history.replaceState(null, "", window.location.pathname);
      openPage("gmail");
    }
  });
} else {
  showAuth();
}
