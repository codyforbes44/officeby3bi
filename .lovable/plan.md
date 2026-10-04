# Muse mailbox organizer

## What you'll get

- Every mailbox folder gets an **Organize with Muse** action.
- Muse can suggest safe moves to Inbox, Archive, Spam, or Trash, group messages into useful custom categories, and apply user-written mailbox instructions.
- A review screen shows every proposed change before anything is applied. Users can include or exclude individual suggestions.
- Custom categories are reusable across folders and visible as filterable category chips in the current folder.

## Behavior

1. The user opens any folder and selects **Organize with Muse**.
2. They choose a preset such as Clean up, Categorize, or Both, and can add plain-language instructions.
3. Muse analyzes a bounded set of messages from the visible mailbox/folder using sender, subject, date, and snippet—not attachments or full HTML.
4. The app validates Muse's structured suggestions and presents them for review.
5. Only checked suggestions are applied after confirmation. Sent and Draft messages can be categorized, but are never moved by Muse.

## Technical details

- Add owner-scoped `mail_categories` and `email_category_assignments` tables with grants, row security, and cascade cleanup.
- Add authenticated server functions to generate and apply an organization plan. The planning function requires Meta Muse and returns validated message IDs, destinations, categories, and brief reasons.
- Apply moves and category assignments transaction-safely within the signed-in user's data boundary.
- Add the organizer dialog, progress/error states, review controls, and category filtering to each folder view.
- Keep processing bounded to the newest 200 messages currently represented by the folder and optional address filter.
- Record the mailbox-organization safety boundary in the project architecture rules.
- Verify the signed-in flow on desktop and phone layouts without applying destructive suggestions to real mail.
