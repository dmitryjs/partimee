"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main>
      <h1>Ошибка</h1>
      <button type="button" onClick={reset}>
        Повторить
      </button>
    </main>
  );
}
