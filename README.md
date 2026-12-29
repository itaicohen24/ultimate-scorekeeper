# Ultimate scorekeeper

Web app for keeping score at ultimate league days. Plain HTML and JavaScript in `docs/`, no build step. Data is in Cloud Firestore.

- `docs/index.html`: the app
- `docs/sdk-13.5.1/`: Firebase web SDK 13.5.1, copied from the `firebase` npm package
- `docs/sw.js`: lets the app open without signal
- `firestore.rules`: who can read and write what. Paste into Firebase console > Firestore Database > Rules after every change.
- `test/*.cjs`: end-to-end tests against the local Firebase emulators (`lib.cjs` is shared setup)

Admins are documents in the `admins` collection. The document ID is the person's user ID (shown in the app after login) and the field `role` is `owner` or `admin`.

Test (needs Node, Playwright and Java 21 with firebase-tools 14):

    firebase emulators:exec --project ultimate-scorekeeper-27751 --only auth,firestore "node test/e2e.cjs"
    firebase emulators:exec --project ultimate-scorekeeper-27751 --only auth,firestore "node test/editor.cjs"
    firebase emulators:exec --project ultimate-scorekeeper-27751 --only auth,firestore "node test/drive.cjs"
Hosted with GitHub Pages from the `docs` folder on the default branch.
