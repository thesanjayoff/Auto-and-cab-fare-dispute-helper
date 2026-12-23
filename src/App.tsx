import { APP_NAME, APP_NAME_TA } from './config/appConfig';

export default function App() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-[var(--primary)]">{APP_NAME}</h1>
      <p className="text-base text-[var(--ink-muted)]">{APP_NAME_TA}</p>
    </main>
  );
}
