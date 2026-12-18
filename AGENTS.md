<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

<!-- AGENT-MEMORY:BEGIN -->
- CRM pages share a TanStack Query cache backed by authenticated server functions and active-team RLS; never seed runtime data, because the live workspace must start empty.
- Evolution credentials and webhook tokens are encrypted server-side; only administrators configure them, and manual CRM message sending is blocked; explicitly activated live flows use the authenticated scheduled executor, so private keys never return to browsers.
- Webhook ingestion uses an atomic database function with receipts and an eight-message buffer to prevent duplicates and lost updates.
- Initialize simulator state from cloned live catalog, customers and saved flows; tests never write back to CRM or WhatsApp, and fixtures stay under src/test/fixtures.
- Flow edits are local drafts until an explicit successful save; simulation is the default; live activation requires explicit confirmation, and activation validation runs on the server.
- Conversation deletion clears the message buffer and summary while preserving the customer; customer deletion removes CRM records but never reservation data.
- Live summaries use the administrator’s own OpenAI key and previous summary plus eight mirrored messages; keyword analysis remains simulator-only.
- CRM memberships and invitations use dedicated crm_ tables and helpers; never change reservation roles, policies or signup behavior, to isolate permissions.
- AI writes compare the last message ID and merge AI-owned tags separately from manual tags, to prevent stale analysis and lost edits.
- AI configuration lives in a dedicated settings panel; its server operation validates membership and administration before reading or changing configuration, so credentials never return to browsers.
- Shared CRM route errors show access failures and retry through Router and Query invalidation, so failed loaders can recover without bypassing sign-in.
- Evolution webhook parsing is shared (src/lib/evolution.ts) between /api/public/evolution/webhook and the simulator so tests match production input.
- Resolve individual Evolution JIDs in one shared helper, preferring a supplied phone JID over a numeric LID, so inbound and mirrored parsing follow the same rules.
<!-- AGENT-MEMORY:END -->
