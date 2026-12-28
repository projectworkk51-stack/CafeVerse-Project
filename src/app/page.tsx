import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-6 py-8">
      <header className="flex items-center justify-between">
        <p className="font-display text-2xl">CafeVerse</p>
        <nav className="flex gap-5">
          <Link href="/login">Log in</Link>
          <Link href="/register">Register</Link>
          <Link href="/profile">Profile</Link>
        </nav>
      </header>

      <section className="grid items-end gap-10 py-16 md:grid-cols-[3fr_2fr]">
        <h1 className="font-display text-5xl leading-[1.05] md:text-7xl">Walk in before you get there.</h1>
        <div className="mx-auto flex h-80 w-56 items-end justify-center rounded-t-full border-8 border-roast bg-espresso pb-8 text-cream">
          <span className="font-display text-xl">The Roastery</span>
        </div>
      </section>

      <p className="max-w-md border-t border-beige pt-6 text-roast">
        Look around a cafe in 360°, read the menu and pick your own table. Opening soon.
      </p>
    </main>
  );
}
