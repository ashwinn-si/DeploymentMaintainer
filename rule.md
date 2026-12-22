# Rule: every frontend change also goes into the admin controller

The dashboard in `web/` also lives inside the admin controller, a separate repo. The two do not share code, so a change
made only here never reaches https://admin.ashwinsi.in. **A frontend change is not finished until it is in both repos,
committed and pushed in both.** Do this in the same piece of work, without being asked.

| | This repo | Admin controller |
| --- | --- | --- |
| Local folder | `~/projects/DeploymentMaintainer` | `~/projects/adminControlPannel` |
| GitHub | `ashwinn-si/DeploymentMaintainer` | `ashwinn-si/adminControlPannel` |
| Frontend code | `web/src/` | `src/apps/deployment-maintainer/` |
| Branch to commit and push | `master` | `main` (it has no `master`) |

## When it applies

- Any change under `web/` that a user can see or that changes behaviour: pages, components, hooks, `lib/`, `api.js`,
  `public/`, `vercel.json`.
- A change in `server/` or `control/` that alters an API the dashboard calls. Update both frontends.

It does not apply to `web/src/dev/mockApi.js`, `web/test/`, the login page, or build config that only this repo uses.

## Steps

1. Make and check the change here (`npm run build`, and `npm test -w web` if `lib/` changed).
2. In the admin controller, read its `CLAUDE.md` and `src/ui/README.md`, run `git status`, and pull `main`.
   Leave uncommitted work that is not yours alone.
3. Port the change. **Do not copy `.jsx` files over**; the UI kits differ:

   | Here | Admin controller |
   | --- | --- |
   | `components/ui/*` | `src/ui` (`import { Button, Card, ... } from '../../../ui/index.js'`) |
   | `react-hot-toast` | `notify.success()` / `notify.error()` |
   | `var(--text-muted)`, `var(--border)`, ... | theme classes: `text-text-secondary`, `border-base-300`, ... |
   | `<Tabs tabs={[{ value, label }]}>` | `<Tabs items={[{ key, label }]}>` |
   | `<Button><Icon /> Text</Button>` | `<Button startIcon={Icon}>Text</Button>` |
   | `<Input label hint>` | `<FormField label help><Input /></FormField>` |
   | `context/ServerContext.jsx` | `context.jsx` |
   | `GlassCard`, `DeploymentRow` | `Card`, `DeploymentsTable` |
   | cookie session in `api.js` | central bearer token; keep its `api.js` and only add the new endpoints |

   Plain logic in `lib/` with no UI (`siteFiles.js`, `sitePreview.js`, `slug.js`) is copied unchanged. Keep it identical.
   `public/` files and headers in `web/vercel.json` need the same treatment in the admin controller's `public/` and
   `vercel.json`, which sends `X-Frame-Options: DENY` on everything except `site-preview.html`.
4. Add or update the feature doc in its `docs/features/` (its `CLAUDE.md`, section 7).
5. Run `npm run build` there. It must pass.
6. Commit and push both repos. End the admin controller's commit message with the commit it came from:
   `Ported from DeploymentMaintainer@<short sha>`.
7. Tell the user what was changed in each repo. If a step could not be done (repo missing, push refused, build failing),
   say so; never report the change as finished.

If the new screen needs new backend code, the servers must be updated too: pushing does not deploy the agent or the
control plane (see `DEPLOYMENT.md`).

## Finding changes that were missed

```bash
git log --oneline -- web                                                          # here
git -C ../adminControlPannel log --oneline -- src/apps/deployment-maintainer      # there
```

Compare the code itself before porting: older admin controller commits do not name the commit they came from.
Everything up to `17454cd` is ported.
