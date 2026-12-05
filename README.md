<p align="center">
  <a href="https://comparecloudcosts.com/yourcloud"><img src="ccc-logo-shield-transparent.png" alt="Compare Cloud Costs logo" width="160"></a>
</p>

# Compare Cloud Costs — Community Edition

### Built for AWS Amplify

> **Compare Cloud Costs — Community Edition is designed to be deployed on AWS Amplify: connect the repo, deploy, done — $0 on the Amplify free tier.**
>
> [Amplify Console](https://console.aws.amazon.com/amplify) · [Amplify Documentation](https://docs.amplify.aws/) · [Amplify Hosting](https://aws.amazon.com/amplify/hosting/) · [Create a free AWS account](https://aws.amazon.com/free/)

An open-source, static-first cloud pricing comparison app across the **6 core clouds** — **AWS, Azure, Google Cloud (GCP), Oracle Cloud, DigitalOcean, and Alibaba Cloud** — covering **12 product categories** (Artificial Intelligence, App Hosting, Containers, Data & Analytics, Databases, GPU, Integration, Networking, Security & Identity, Serverless, Storage, and Virtual Machines).

> **The full Compare Cloud Costs — all providers, the AI Architect, and the MCP server — lives at [comparecloudcosts.com](https://comparecloudcosts.com).**

This community edition is optimized for AWS Amplify and backed by a single JSON snapshot (`src/data/catalog.json`). No database, no backend server, and no environment variables are required to build or run it.

---

## Why AWS Amplify

- **Free tier for static hosting**: Deploy and host the exported `out/` bundle at **$0/month** on the AWS Amplify free tier.
- **Global CDN and HTTPS by default**: Every Amplify deployment is served over a global CDN with managed TLS certificates out of the box.
- **CI/CD straight from GitHub**: Push to `main` and Amplify automatically runs `amplify.yml` (`npm ci` → `npm run build`) and publishes `out/`.
- **Custom domains**: Attach your own domain in a few clicks with automatic DNS verification and SSL renewal.
- **No servers to manage**: Pure static export means zero compute instances, zero database administration, and zero runtime environment variables.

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

## Deploy on AWS Amplify (the designed-for path)

```mermaid
flowchart LR
  F["1. Fork Repo on GitHub"] --> C["2. Connect Repo in Amplify Console"]
  C --> B["3. Build & Export out/<br/>(via amplify.yml)"]
  B --> L["4. Live Amplify URL"]
```

Deploy on Amplify in minutes by following these numbered steps (running cost: **$0 on the AWS Amplify free tier**):

1. **Fork the repository**: Open [github.com/rodrigo-orzari/ccc-community](https://github.com/rodrigo-orzari/ccc-community) and click **Fork** → **Create fork** to copy it to your GitHub account.
2. **Open AWS Amplify**: Sign in to the AWS Management Console, search for **AWS Amplify**, and open the [Amplify Console](https://console.aws.amazon.com/amplify) (if you need an account, [create a free AWS account](https://aws.amazon.com/free/)).
3. **Create a new app**: Click **Create new app** (or **Deploy an app**).
4. **Choose GitHub**: Select **GitHub** as your Git provider and click **Next**.
5. **Authorize & pick your fork**: Authorize AWS Amplify to access GitHub if prompted, select your forked `ccc-community` repository and the `main` branch, and click **Next**.
6. **Confirm build settings**: Amplify automatically detects `amplify.yml` at the repository root (`npm ci` → `npm run build` → `out/`). Leave all defaults as-is, do **not** add any environment variables, and click **Next**.
7. **Deploy**: Review the summary and click **Save and deploy**.
8. **Open your live site**: Wait ~1–2 minutes for the Provision → Build → Deploy steps to turn green, then click the generated `https://main.<app-id>.amplifyapp.com` domain link.

---

## Prerequisites & Local Quick Start

- **Node.js**: v18.0.0 or higher (v20+ recommended)

No PostgreSQL, no Docker, and no `.env` file are needed to run or build the app.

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

## AWS & Amplify Resources

- [AWS Amplify Documentation](https://docs.amplify.aws/) (`docs.amplify.aws`)
- [AWS Amplify Hosting User Guide](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html)
- [AWS Amplify Pricing](https://aws.amazon.com/amplify/pricing/)
- [AWS Free Tier](https://aws.amazon.com/free/) (`aws.amazon.com/free`)
- [AWS Builder Center](https://builder.aws.com/)
- [`aws-amplify` GitHub Organization](https://github.com/aws-amplify)

---

## License

Licensed under [AGPL-3.0](./LICENSE). If you modify this code and run it as a network service, you are required to make your modified source code available to your users under the same license.
