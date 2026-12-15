# RoarInsight Apps Showcase

Standalone Next.js app for `apps.roarinsightcorp.com`. This is a separate Vercel
project and does not depend on the main website's frontend deployment or the
shared business database.

## What visitors can explore

- Eight service capability demos: software, web platforms, AI/ML, workflow
  automation, security concepts, data analytics, IT integration planning, and
  technology learning.
- Product destinations for Lux-Let, PayTrain, Gbyte Commerce, LeadsRein,
  Future Tech Academy, and the CollectLoop scaffold.
- Clear labels distinguishing live apps, integrated features, prototypes, and
  work in development.

All simulations are client-side examples with fictional values. They do not
send email, call external AI or search services, scan systems, collect payment,
write to customer records, or connect third-party accounts.

## Run locally

```powershell
npm install
npm run dev
```

## Deploy

Link this directory to the standalone `roarinsight-apps` Vercel project and add
`apps.roarinsightcorp.com` as a project domain. This app has no database
environment variables. Vercel may require a DNS CNAME from the domain's DNS
provider before the custom subdomain becomes active.
