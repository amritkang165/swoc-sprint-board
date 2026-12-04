# SWoC Sprint Board

A little focus for your open-source journey. A small deadline tracker built with Codex for the Social Winter of Code community challenge.

Contributors and study groups often scatter tasks across chat messages, issue links, and notes. Sprint Board puts the next step, its project, and its deadline in one place.

## Try it

**[Open the public app](https://swoc-sprint-board-amrit.aistudio-2220.chatgpt.site)** — no account required.

Requires Node.js 20 or newer. No dependencies are needed to run the app.

```sh
git clone https://github.com/amritkang165/swoc-sprint-board.git
cd swoc-sprint-board
npm start
```

Open **http://localhost:4173**. Start with the clearly labeled example board, or choose **Start fresh**. The sample dates are relative to the day you first open it; they are examples, not official SWoC deadlines.

![Sprint Board desktop preview](docs/sprint-board-desktop.png)

## What you can do

- Create, edit, complete, reopen, and delete tasks; undo a deletion for 12 seconds.
- Drag cards between To do, In progress, and Completed. You can also change status in the editor on mobile or with a keyboard.
- Filter by project, priority, due today, overdue, or the next seven calendar days.
- Search titles, projects, and notes; sort by deadline, priority, or name. Press `/` to search.
- Add reference links and notes.
- Export the full board to JSON; import another board without replacing existing task IDs.
- Keep your board between visits using your browser’s local storage.

## Data and sharing

Your board lives in this browser on this device. There is no account, backend, analytics, or live collaboration. Sharing an export is a manual handoff; changes to an existing task ID are not merged or synchronized. Export regularly for a portable backup. Clearing site data removes locally saved tasks. Private browsing or storage restrictions can prevent persistence; the app shows a warning when saving fails. The interface requests fonts from Google Fonts, with local fallback fonts.

Imports validate the entire file before changing the board. Only HTTP(S) reference links are accepted, task text is rendered as text, and files are limited to 2 MB / 5,000 tasks. Due dates use the viewer’s local calendar day rather than UTC.

## Development

The app uses plain HTML, CSS, and JavaScript modules in `dist/`. No build step is required. `server.mjs` serves it locally; `.openai/hosting.json` configures Sites hosting.

```sh
npm test
npm ci
npx playwright install chromium
npm run test:browser
```

The Node tests cover calendar boundaries, filtering, import validation, and safe merges. The browser tests cover the task lifecycle, reload persistence, safe text rendering, import/export, drag and drop, and mobile layout.

## Built with Codex

Codex helped plan the scope, implement the interface and task model, and run tests. For challenge submission, include a screenshot of the actual Codex conversation or build session. An app screenshot alone does not show how Codex was used. Crop credentials and private information before sharing.

This is an independent community project, not an official SWoC product. No OLake repository code was changed and no issues, comments, or PRs were submitted as part of this build.

## License

MIT. See [LICENSE](LICENSE).
