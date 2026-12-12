# Two Steps ♡

One question. Two people. A little world of your own.

Two Steps is a small, open-source first-date invitation and a private, shared 3D island. It is inspired by the general shared-date concept of [Twolo](https://twolo.co/), but is an independent project with original CSS, 3D models and scenery built procedurally in code, and no copied assets or matching service.

## V2: Our Little World

All geometry, characters, flowers, buildings and the boat are built in JavaScript from reusable primitive meshes; no fal account, paid assets, image downloads or custom backend are needed. The 3D engine loads on world entry. A WebGL-capable browser and internet access are required. Graphics use a capped device pixel ratio, shared geometry/materials and simple lighting for mobile performance. No paid services are required for the intended deployment, although CDN and free signaling availability are outside the project’s control. No music or voice chat is included in this release. The boat timeline starts when each browser receives the activity state, so minor timing differences are possible.

## Run locally

No Node.js, package installation, API key, database, or build step is required. The app uses vanilla ES modules, Three.js 0.160.1 and PeerJS 1.5.5 (both pinned CDN dependencies).

1. Extract the ZIP into a folder.
2. In a terminal, change to the folder containing `index.html`.
3. Run `python -m http.server 8000` (Windows: `py -m http.server 8000` if needed).
4. Open `http://localhost:8000` in a browser. Do not double-click `index.html`: browsers restrict ES modules under `file://`.
5. Keep an internet connection for the CDN dependencies and the PeerJS Cloud signaling service.

## Deploy free on GitHub Pages

1. Create a new public GitHub repository named `two-steps` (or any name you prefer).
2. Upload the seven project files directly into the root of the repository; do not put them inside an extra nested folder. GitHub's **Add file → Upload files** works, or use GitHub Desktop.
3. Open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, then `main` and `/ (root)`, then **Save**.
4. Open the published address, typically `https://YOUR-USERNAME.github.io/two-steps/`, after GitHub finishes deployment. Use the HTTPS version.
5. Create a room on the live site and share the generated invitation link. Leave the sender's tab open. The app is static; GitHub Pages does not run a signaling server for you.

## How it works

- The sender enters two first names and generates a URL such as `https://example.github.io/two-steps/#room=AbC123xyZ9&her=Anna&him=Sam&key=...`.
- The sender registers the ten-character room code as the PeerJS ID. The receiver sees an intro, six customizable questions, and a final invitation. Quiz answers are not transmitted. A fixed **Not right now** action is always available on the final screen, independently of the playful secondary button.
- When the recipient makes a decision, their browser creates a PeerJS peer with a separate random ID and connects to the room. The first message contains the capability key and decision. The host checks the key and locks to the first authorized guest ID. Only one authorized connection may exist at a time; other connections are rejected. The room stays reserved for that guest while the host page remains open.
- If both browsers connect after a Yes, the island opens. The sender is not automatically notified while the recipient is still answering. A decline is sent if the sender is available; if not, the recipient is not asked to try again. A Yes can be retried from the same open recipient page.
- Arrow keys, WASD, touch joystick and direction buttons move the two 3D avatars; destination buttons or projected in-world labels walk toward a place. Rotate and zoom the third-person camera with the viewport controls. Press E or use **Go here together?** when nearby. The other person must accept. Chat appears in the panel and briefly above avatars. Position snapshots are sent approximately every 67 ms (15 Hz, subject to browser scheduling).
- The host validates and manages activity state. Both players see the same activity choices and turns. The lagoon ride is an 18-second synchronized activity with a procedural 3D boat with both avatars aboard; no audio is included. Each finished activity offers an editable message to copy manually.
- Either participant can end an activity or exit the entire world. A transient disconnection resets world state and allows the guest to retry without re-answering. Reloading or closing a page ends its in-memory session; the sender must create a new invitation if they reload. Browser close notifications are best effort.

## Privacy, consent and limitations

This app does not have analytics, a database, cookies, or local/session storage. It does not send the names over the app's PeerJS data channel; both names are already in the invitation. Names are in the URL fragment and page memory. A fragment is not part of the HTTP request sent to GitHub Pages; query-form links (`?room=...&her=...&him=...&key=...`) are accepted for compatibility but may expose names to host logs. A generated room requires its full key, so a query-form link with no key cannot connect to that room. Share the entire link privately. Links can still remain in browser history, clipboard, screenshots or the messaging app used to share them. The key is a bearer capability, not identity verification: anyone with the link can try to join first.

The PeerJS Cloud service handles signaling, and WebRTC uses ICE/STUN to discover connectivity; those services can see network metadata such as IP addresses and peer IDs. CDN providers receive ordinary script requests. WebRTC encrypts the data channel in transit; chat, activity answers, position, decision and the handshake key are sent to the other browser. There is no app-side persistent storage, but the recipient could copy or screenshot information. Do not enter sensitive information. The app cannot guarantee that third-party services keep no logs, or that a malicious modified client respects the rules. It does not authenticate a real-world identity. Some networks block peer-to-peer WebRTC or require a TURN relay; the default configuration depends on PeerJS Cloud and its ICE configuration. Free signaling is not an availability guarantee. Background tabs/mobile screen locking may throttle or suspend networking and animations. Keep both pages open and active. No offline queue, push notifications, matchmaking, account system or cross-device persistent world is provided.

## Customize `config.js`

`QUESTIONS` is the invitation quiz: each object contains `question`, two `answers`, and two matching `replies`. `TEASES` controls the limited playful animation; a fixed decline remains available. `MAP` defines bounds, spawn positions, movement, interaction radius and lagoon geometry.

Add a new destination by inserting one object in `PLACES`:

```js
{
  id: 'library',             // unique stable slug
  name: 'Library',           // visible label
  icon: 'library',           // built-in drawing type or generic cottage
  emoji: '📚',
  x: 395, y: 255,            // walkable world coordinates (960 × 720)
  color: 0xb8a3cd,           // Three.js hexadecimal color for roof
  description: 'A quiet corner for two.',
  activity: {
    kind: 'questions',       // questions | choices | ride
    title: 'A story for two',
    questions: ['What book would you recommend?', 'What is your favorite story?'],
    plan: 'Bookshop and coffee this Saturday?'
  }
}
```

For `questions`, supply a nonempty `questions` array; participants alternate answering the questions. For `choices`, supply `prompt`, a nonempty unique `options` array, and `plan`; both must vote. For `ride`, supply `duration` in seconds (1–120) and `plan`. Each activity also needs `title`. Built-in drawing types are `cafe`, `cinema`, `shops`, `lagoon`, `garden`, and `bench`. An unknown icon draws a generic cottage. Choose a walkable location clear of existing destinations. The map's paths, markers, shortcuts and activity UI derive automatically from `PLACES`. Both browsers must run the same deployed config. To add a new activity *type*, extend the host reducer and activity renderer in `app.js` as well.

## Two-tab test checklist

- [ ] Open the app locally via HTTP localhost or on GitHub Pages via HTTPS. In tab A, create an invitation. Verify **Room online** and copy the link.
- [ ] Open the complete link in tab B. Confirm the names, answer all six questions, and select **Yes**. Both tabs should show the island.
- [ ] Move using keyboard and touch controls; verify both characters move in the other tab. Send a chat in both directions and look for bubbles. Rotate and zoom the camera; check that movement follows the camera direction and destination shortcuts avoid the lagoon and buildings.
- [ ] Walk to the Cafe, invite, and accept in the other tab. Alternate answers, complete the activity and copy the plan. Try the Cinema, Shops, Garden, Bench and Lagoon activities too.
- [ ] Reject an activity and verify both return to the idle panel. Try joining from tab C while the room is occupied; it must be rejected.
- [ ] Exit one tab using **Exit**; the other should receive a polite closure notice.
- [ ] Create a fresh invitation and choose the fixed **Not right now** button. Both should receive respectful messages. Try a fresh invitation with the sender offline; Yes must offer retry, while decline must not pressure the recipient to retry.
- [ ] Open a new room and test reduced-motion, keyboard navigation, small mobile viewport, touch joystick, long names, and chat text containing HTML (it should render as text).
- [ ] Finally test with two physical phones on separate networks. The default PeerJS Cloud connectivity can vary by network, and two same-device tabs are not proof that all Internet connections will work.

## Verification

All JavaScript files passed syntax checks. Static checks passed for all 48 spawn/destination routes, configured place coordinates, DOM IDs, and the host activity reducer (consent, turn validation, voting and rejection). Browser navigation and CDN access were blocked in the build environment; actual 3D rendering and live multiplayer remain unverified. Complete the two-browser checklist before distributing invitations.

## Files

- `index.html`: accessible screen markup, CDN scripts and module entry point.
- `style.css`: responsive UI, night-sky motion, map controls, activity styling.
- `app.js`: screen state, invitation, PeerJS handshake, activity reducer and UI.
- `world.js`: Three.js scene, procedural meshes, third-person camera, grid routing, local movement, remote interpolation, 3D boat ride and controls.
- `config.js`: editable content and map settings.
- `LICENSE`: MIT license for this project's original code. Three.js and PeerJS are separately licensed dependencies; see their own project licenses.

## License

MIT. You may modify, redistribute or host the project under the terms in `LICENSE`.
