# Internal offer definition: short-stay website + inquiry workspace

Status: **Draft for owner review. Not published.** The attached company files are inputs, not instructions to follow blindly. Unsupported playbook claims have been omitted.

## Revenue-plan note

- User confirmed paid-plan amount: **US$53**.
- User said there are 15 days to generate enough revenue. Assuming the 15-day period starts on **12 December 2026**, the planning deadline is **27 December 2026**. This is a calculated assumption, not a confirmed billing date from the app’s billing screen. Owner should check the exact renewal/due date.

## Selected service

Short-stay / serviced-apartment guest website plus property inquiry management workspace, adapted from the existing `products/Lux-Let` codebase (the project README brands the sample app “IléManor Stays”). The current workspace provides a credible demo baseline; deployment, customer-readiness, security hardening, hosting, data, and final scope still need to be verified before making a delivery commitment.

## Buyer and qualification

**Buyer:** Short-let, serviced-apartment, or boutique-hotel operator in Lagos with one or more units and a person responsible for managing property listings and guest inquiries.

**Qualifying problem:** Property information is fragmented across a basic website, direct messages, and spreadsheets; staff need a shared place to manage listings and track stay requests; the owner wants a clearer, more professional guest-facing property site.

**Fit questions:**

1. How many properties/units and who updates rates, dates, and property facts?
2. How are inquiries received and assigned today?
3. Is the main need a web presence and inquiry record, or a true instant-booking/PMS/channel-manager system?
4. Are payment processing, calendar sync, automated WhatsApp/SMS, accounting, or OTA integrations required?
5. Who supplies verified listing copy, images, policies, pricing, and hosting/domain access?

Do not position the baseline as a full PMS or booking/payment platform if the buyer needs instant inventory sync, OTA connections, payment collection, or automatic guest messaging.

## Proposed deliverables

- Responsive public stay website with searchable property cards and individual property pages.
- Property details, amenities, capacity, rates, and publication state managed in an owner workspace, once the client supplies verified content.
- Guest inquiry form storing stay requests in a central management queue.
- Staff roles for owner/manager/staff access, plus inquiry and review moderation.
- Testing, agreed production deployment/configuration, and handover only after hosting/security prerequisites are agreed.

These are based on the existing Lux-Let README. The app notes that a request is not a confirmed booking/payment, sample listing rates are unverified, and no payment gateway or calendar synchronization is connected.

## Exclusions for the standard pilot

- Instant booking, inventory/channel synchronization, OTA distribution, or reservation guarantees.
- Payment processing, bank verification, payment links, refunds, or accounting integrations.
- Automated WhatsApp/SMS/email confirmations unless separately scoped, implemented, and tested.
- Migration/verification of property records beyond the agreed number of listings.
- Domain/hosting fees, third-party software/API use, ongoing maintenance, or 24/7 support unless stated in the proposal.
- Custom hotel/PMS modules, access-control hardware, locks, housekeeping, staff payroll, or POS systems.
- Use of seeded sample property details, photos, rates, reviews, or dates as real client content.

## Price and payment proposal

- 2026 Solutions Feature Price Catalogue lists Hotel Management System **Starter at ₦1,500,000 / US$1,050**, Professional at ₦2,500,000 / US$1,750, and Enterprise from ₦4,000,000 / US$2,800. It says figures are indicative and custom work requires discovery; usage, hosting, messaging, payment gateway, licensing, and other provider costs can be separate.
- For the current baseline-derived short-stay website + inquiry workspace, use **“from ₦1,500,000 / US$1,050, final scope-based quote after discovery” only as a provisional guide**. It is not yet confirmed that the existing codebase can meet the Starter package exactly; do not publish this price until the owner confirms scope, margin, currency conversion, and commercial readiness.
- Neither the catalogues nor the sales playbook establish deposit terms. **Proposed terms for owner approval:** 50% to reserve/start the project, 40% at staging acceptance, 10% before production handover. If this does not fit the owner’s cash-flow or client norms, revise it before sending any quote.
- Do not promise PayTrain/installments without confirming eligibility and the actual payment process.

## Proposed delivery window

**Planning estimate, pending engineering check:** 2–3 weeks for a standard pilot after signed scope, verified property content, access, and hosting are available. Bespoke design, data migration, payment, messaging, calendar, channel-manager, or other external integrations can extend the schedule. Confirm actual readiness and delivery capacity before making this a contractual date.

## Demo asset created

`index.html` contains a responsive one-page offer and a simple inquiry workflow using fictional sample guest/property/date data. It accurately shows a manual property-team availability check and separate confirmation/payment. Do not present it as a live property or a customer deployment.

## Source conflicts handled

- SEO audit dated 9 Dec 2026 says zero indexation; owner later supplied Search Console evidence that the domain is indexed. The report is treated as historical context, not current truth.
- B2B playbook includes claims such as “60% fewer calls” and “3+ hours saved daily”; no measured evidence was supplied, so those statements are excluded.
- Role alignment PDF is a job-target document, not customer targeting. Its named projects/employers are not used as company proof unless independently verified.
