# Cloud Code Editor

Cloud Code Editor is a browser-based collaborative coding workspace built with React. Sign in with Google, create files or projects, edit code with Monaco Editor, run supported languages, and collaborate with other users in real time.

## Features

- Google authentication with Firebase Auth
- Monaco Editor support for JavaScript, Python, C, C++, Java, C#, HTML, CSS, and plaintext
- Real-time file and project persistence with Cloud Firestore
- Public or private files and projects
- Project organization and ZIP downloads
- Individual file downloads and deletion
- Live preview for JavaScript and HTML files
- Remote execution for Python, C, C++, Java, and C# through RapidAPI
- Real-time presence, cursor and selection indicators, typing status, and per-file chat
- Light and dark themes
- Responsive desktop and mobile layout

## Tech Stack

- React 19
- Create React App
- Monaco Editor via `@monaco-editor/react`
- Firebase Authentication and Cloud Firestore
- Axios for code execution requests
- JSZip for project downloads

## Prerequisites

- Node.js and npm
- A Firebase project with Google sign-in enabled
- Cloud Firestore configured for the application
- A RapidAPI account with access to the configured code execution service
- Node.js for the server-side execution proxy

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
RAPIDAPI_KEY=your_rapidapi_key
RAPIDAPI_HOST=judge0-ce.p.rapidapi.com
PORT=5000
```

These variables are read only by `server.js`; do not prefix them with `REACT_APP_`, because Create React App exposes `REACT_APP_*` values to the browser. The Firebase client configuration is defined in `src/firebase.js` and is expected to be visible in the browser, but should be protected with Firebase/Google API restrictions.

### 3. Start the application

```bash
npm start
```

In a second terminal, start the execution proxy:

```bash
npm run server
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The frontend forwards `/api/run` requests to the local server, which keeps the RapidAPI credentials private.

For a production-style local run:

```bash
npm run serve
```

## Deploying with Vercel

Import the GitHub repository into Vercel. Vercel will build the React app and deploy `api/run.mjs` as the server-side code execution function.

In the Vercel project settings, add these environment variables for the Production and Preview environments:

```text
RAPIDAPI_KEY=your_new_rapidapi_key
RAPIDAPI_HOST=judge0-ce.p.rapidapi.com
```

Redeploy after adding or changing environment variables. Do not upload `.env`; Vercel stores these values securely and provides them to the serverless function at runtime.

## Using the Editor

1. Select **Continue with Google** to sign in.
2. Create a project or standalone file from the workspace sidebar.
3. Open a file and edit it in Monaco Editor. Changes are saved to Firestore as you work.
4. Use **Run Code** for supported programming languages.
5. Preview HTML and JavaScript files in the output panel.
6. Use the visibility control to make files or projects public or private.
7. Open the chat panel to communicate with other users working on the same file.
8. Download an individual file or export a project as a ZIP archive.

## Available Scripts

### `npm start`

Runs the app in development mode with hot reloading.

### `npm test`

Runs the test suite in interactive watch mode.

### `npm run build`

Creates an optimized production build in the `build` directory.

### `npm run eject`

Ejects the Create React App configuration. This is irreversible and is generally unnecessary for normal development.

## Project Structure

```text
public/          Static assets and the application HTML shell
src/App.js       Editor UI, collaboration, persistence, and execution logic
src/firebase.js  Firebase initialization and Auth/Firestore setup
src/index.css    Application styling, themes, layout, and responsive rules
src/App.test.js  Application tests
```

## Notes

- Code execution requires the server-only RapidAPI environment variables and a valid API quota.
- The local `server.js` is used for development; Vercel uses `api/run.mjs` in deployed environments.
- JavaScript runs in the browser. Python, C, C++, Java, and C# are sent to the configured remote execution service.
- Configure Firestore security rules before deploying the application publicly.
- Never commit your `.env` file or expose private API keys. If a key has ever been bundled into the frontend, revoke it and generate a replacement.
