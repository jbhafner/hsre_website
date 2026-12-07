# Howard Smith Real Estate

A refreshed, responsive website for Netlify, with a Decap CMS editor for monthly posts. Built with Eleventy. Open **START-HERE.html** for the account setup and launch guide.

## Included

- Homepage, Kensington and Talmadge guides, buying and selling pages, Howard's profile, contact form, and supporting pages.
- 82 imported WordPress posts at their original URLs; 12 imported supporting pages; 180 localized image assets.
- Searchable journal with topic/year filters and progressive loading.
- Decap CMS at `/admin/`: rich text, images, draft/review/publish workflow, page editing, and business details.
- Netlify Forms markup, spam honeypot, thank-you page, 404, redirects, RSS, sitemap, canonical URLs, social previews, and structured data.
- Local fonts with licenses and a pinned, bundled Decap CMS 3.19.0 editor.

## Development

Use Node 22 (see `.nvmrc`). Node 20.14+ also supports this project.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8080. `npm run verify` builds and checks the output. `dist/` is generated. Source lives in `src/`.

## Netlify

Connect this project as the **repository root**. `netlify.toml` supplies the build command `npm run verify`, publish directory `dist`, and Node 22. If you put this project in a larger repository, set the Netlify base directory to its relative path.

Directly uploading `dist/` can preview the public pages, but continuous deployment from GitHub is required for CMS publishing to update the live site. Do not upload `node_modules` or `dist` to GitHub.

Configure the GitHub repository in `src/admin/config.yml`, then install Netlify's GitHub OAuth provider. See START-HERE.html and the official [Decap GitHub backend guide](https://decapcms.org/docs/github-backend/) and [Netlify OAuth guide](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/). This uses GitHub authentication, rather than the deprecated Git Gateway service. Keep the GitHub OAuth client secret in Netlify only.

The editor includes a clearly labeled, unsaved sandbox preview until the repository placeholder is replaced. Production authentication and publishing require your GitHub and Netlify accounts. They have not been exercised against an account in this build.

## Monthly publishing

Visit `/admin/`, sign in with GitHub, choose Blog posts, and create an entry. Set title, URL slug, publication date, short description, topic, cover image, accessible image description, and article. Save drafts privately through the editorial workflow. Publish when ready; GitHub changes trigger a Netlify build. Leave "Hide from website" off when publishing.

Publication dates do **not** automatically schedule deployment. Future-dated and hidden posts are excluded from generated pages, the journal, RSS, and sitemap; a build on or after the publication date is required. Publishing immediately with the current date is the normal monthly workflow.

Existing posts retain their original slugs. Keep a published slug unchanged or add a redirect in `src/_redirects`. Images you upload are stored under `src/assets/images/uploads`. The CMS can also edit existing page content and business contact details. Homepage composition is maintained in `src/index.njk`.

## Migration record

`migration/wordpress-backup.json` contains the public REST export. `migration/report.json` lists imported URLs, asset sources, and warnings. The migration copied published posts, not unpublished WordPress drafts, comments, plugin settings, email subscriptions, analytics, or form submissions.

Two source posts contained no article text (`thinking-of-getting-your-house-ready-to-sell` and `listing-1545-hilltop-drive`); their pages display archive notes. Historical property entries are labeled as archives. The original privacy and terms text was retained, with template website addresses corrected. Both legal pages include dated WordPress-specific wording and should be reviewed before launch. Market data was migrated as published, not independently re-researched.

The redesigned contact form replaces WordPress form plugins. Enable Netlify form detection, redeploy, and configure submission notifications in Netlify; test a real submission before pointing the domain. Local preview prevents sending the form and explains that no message was sent.

The optional `npm run import:wordpress` command reads public WordPress content without changing the old site. It preserves existing local article files. It updates migration exports and downloads newly discovered assets. It is a migration utility, not part of the build or CMS publishing.

## Verification

`npm run verify` checks generated page language, one H1, metadata, internal destinations/assets, JSON-LD, all original article URLs, CMS config and bundle, and Netlify form markup. Browser QA covered journal search and the sandbox editor. Real OAuth, deployment, DNS, form delivery, and CMS publishing need the account setup described in the launch guide.
