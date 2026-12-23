This is the frontend for Strongman AI, a webapp designed by Noah Chang (dev portfolio: noahchang.vercel.app) and Demir Ilhan. We are two high schoolers who aimed to make getting fit easy for everyone, whether you are completely new or plateauing completely. Our backend architecture is privated, however our designs and CSS are held inside of this public repo. The service is completely free to use and backed by research done across several weeks regarding progressive overload and factors affecting how effectively a human can reach their peak athleticism or fitness.

## Repos

The `strongmanai`, `strongmanai-blog` and `strongmanai-app` repos are one product on three subdomains, all using the API at `api.strongmanai.com`:

| Repo | Site | Local |
|------|------|-------|
| `strongmanai` | www.strongmanai.com: landing, about, legal, login and account emails | http://127.0.0.1:3000 |
| `strongmanai-blog` | blog.strongmanai.com: articles, version notes, surveys | http://127.0.0.1:3001 |
| `strongmanai-app` | app.strongmanai.com: the signed-in app and its install page | http://127.0.0.1:3002 |

`npm start` runs this site locally (no install needed). It expects the API at http://127.0.0.1:8080. Use the same host name (`127.0.0.1` or `localhost`) for all sites, or sign-in won't carry over.

Hosted on GitHub Pages; the domain is in `CNAME`. Old and moved addresses are handled by `js/routes.js`, which runs on `404.html`.

These files are the same in all three repos, so change them together: `shared/sites.js`, `shared/api.js`, `shared/cookie-consent.js`, `shared/marketing-nav.js`, `shared/theme.js`, `css/marketing-nav.css`, `css/about.css`, `css/theme.css`, `css/overlay-stack.css`, `css/site-fonts.css`, `css/cookie-consent.css`, `dev-server.mjs`.
