<p align="center">
  <a href="https://comparecloudcosts.com/yourcloud"><img src="ccc-logo-shield-transparent.png" alt="Compare Cloud Costs logo" width="160"></a>
</p>

# Compare Cloud Costs — Community Edition

An open-source, static-first cloud pricing comparison app across the **6 core clouds** — **AWS, Azure, Google Cloud (GCP), Oracle Cloud, DigitalOcean, and Alibaba Cloud** — covering **12 product categories** (Artificial Intelligence, App Hosting, Containers, Data & Analytics, Databases, GPU, Integration, Networking, Security & Identity, Serverless, Storage, and Virtual Machines).

> **The full Compare Cloud Costs — all providers, the AI Architect, and the MCP server — lives at [comparecloudcosts.com](https://comparecloudcosts.com).**

This community edition is a self-contained static Next.js app backed by a single JSON snapshot (`src/data/catalog.json`). No database, no backend server, and no environment variables are required to build or run it.

---

## Architecture

```mermaid
flowchart LR
  P["Refresh Pipelines<br/>(npm run refresh)"] --> J["src/data/catalog.json"]
  J --> N["Static Next.js App<br/>(output: export -> out/)"]
  N --> A["AWS Amplify Hosting"]
  A --> V["Visitor"]
```

---

## Prerequisites

- **Node.js**: v18.0.0 or higher (v20+ recommended)

No PostgreSQL, no Docker, and no `.env` file are needed to run or deploy the app.

---

## Quick Start (Local)

```bash
git clone https://github.com/rodrigo-orzari/ccc-community.git
cd ccc-community
npm install
```

Run the development server:

```bash
npm run dev
```

Or build the static site and serve `out/`:

```bash
npm run build
npx serve out
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Deploy Your Own on AWS Amplify ($0 Free Tier)

```mermaid
flowchart LR
  F["1. Fork Repo on GitHub"] --> C["2. Connect Repo in Amplify Console"]
  C --> B["3. Build & Export out/<br/>(via amplify.yml)"]
  B --> L["4. Live Amplify URL"]
```

Follow these numbered steps to deploy your own copy in under 3 minutes (running cost: **$0 on the AWS Amplify free tier**):

1. **Fork the repository**: Open [github.com/rodrigo-orzari/ccc-community](https://github.com/rodrigo-orzari/ccc-community) and click **Fork** → **Create fork** to copy it to your GitHub account.
2. **Open AWS Amplify**: Sign in to the AWS Management Console, search for **AWS Amplify**, and open it.
3. **Create a new app**: Click **Create new app** (or **Deploy an app**).
4. **Choose GitHub**: Select **GitHub** as your Git provider and click **Next**.
5. **Authorize & pick your fork**: Authorize AWS Amplify to access GitHub if prompted, select your forked `ccc-community` repository and the `main` branch, and click **Next**.
6. **Confirm build settings**: Amplify automatically detects `amplify.yml` at the repository root (`npm ci` → `npm run build` → `out/`). Leave all defaults as-is, do **not** add any environment variables, and click **Next**.
7. **Deploy**: Review the summary and click **Save and deploy**.
8. **Open your live site**: Wait ~1–2 minutes for the Provision → Build → Deploy steps to turn green, then click the generated `https://main.<app-id>.amplifyapp.com` domain link.

---

## Refreshing `src/data/catalog.json`

The repository ships with a pre-built `src/data/catalog.json` snapshot so the app works immediately out of the box.

To regenerate and overwrite `src/data/catalog.json` from the provider pipelines:

```bash
npm run refresh
```

- Public pricing endpoints (AWS, Azure, Oracle) are fetched directly.
- Where a provider API requires credentials or headless scraping, `npm run refresh` automatically falls back to the repository's static config.

### Optional Refresh-Time Environment Variables

These tokens are **only needed to refresh the data (`npm run refresh`), never to run or build the app**. See `.env.example`:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DIGITALOCEAN_API_TOKEN` | No | Enables live DigitalOcean API pricing during `npm run refresh` |
| `ALIBABA_ACCESS_KEY_ID` | No | Enables live Alibaba Cloud BSS OpenAPI pricing during `npm run refresh` |
| `ALIBABA_ACCESS_KEY_SECRET` | No | Secret key paired with `ALIBABA_ACCESS_KEY_ID` |
| `GCP_BILLING_API_KEY` | No | Enables live Google Cloud Billing Catalog API pricing during `npm run refresh` |

---

## License

Licensed under [AGPL-3.0](./LICENSE). If you modify this code and run it as a network service, you are required to make your modified source code available to your users under the same license.
