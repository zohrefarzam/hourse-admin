import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-bold text-forest">404</p>
      <p className="text-lg font-semibold">This page does not exist.</p>
      <Link href="/admin" className="text-sm font-medium text-forest underline-offset-4 hover:underline">Back to overview</Link>
    </main>
  );
}
