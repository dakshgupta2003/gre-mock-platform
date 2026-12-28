import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { checkAccess, type GateResult } from './lib/accessGate';

const root = createRoot(document.getElementById('root')!);

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-6">
      <div className="w-full max-w-lg border border-neutral-400 bg-white p-8">
        <h1 className="text-xl font-semibold">{title}</h1>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-700">{children}</div>
      </div>
    </div>
  );
}

function render(result: GateResult) {
  if (result.state === 'open') {
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
    return;
  }

  if (result.state === 'unreachable') {
    root.render(
      <Panel title="Cannot check this network">
        <p>
          The address lookup this site uses to recognise your network did not answer, so it cannot tell
          whether you are allowed in.
        </p>
        <p className="font-mono text-xs text-neutral-500">{result.reason}</p>
        <p>Try again in a moment, or run the app locally with <code>npm run dev --prefix app</code>.</p>
      </Panel>,
    );
    return;
  }

  root.render(
    <Panel title="Not available on this network">
      <p>This copy is restricted to one network, and the one you are on is not it.</p>
      {result.seen ? (
        <p>
          The address seen for you is <span className="font-mono">{result.seen}</span>. Adding it to the
          allow-list requires rebuilding and redeploying the site.
        </p>
      ) : null}
    </Panel>,
  );
}

// import.meta.env.BASE_URL is "/" in development and "/gre-mock-platform/" in
// the Pages build, so access.json is found in both.
checkAccess(import.meta.env.BASE_URL).then(render).catch(() => render({ state: 'open' }));
