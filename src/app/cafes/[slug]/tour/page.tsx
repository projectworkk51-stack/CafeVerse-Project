import Link from "next/link";

export default function Page() {
  return (
    <main className="px-6 py-16 text-center">
      <h1 className="font-display text-4xl">The virtual tour is being built</h1>
      <Link href="/map" className="mt-6 inline-block underline">Back to map</Link>
    </main>
  );
}
