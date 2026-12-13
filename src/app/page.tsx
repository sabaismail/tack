import { HeroBoard } from "../components/landing/HeroBoard";
import { LandingForm } from "../components/landing/LandingForm";
import { TackMark } from "../components/ui/icons";

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
      <header className="flex items-center gap-2 text-xl font-semibold tracking-tight">
        <TackMark size={26} />
        Tack
      </header>

      <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
        <section>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            Pin it up together.
          </h1>
          <p className="mb-7 mt-4 max-w-md text-lg text-ink-soft">
            A shared board for sticky notes and shapes. Start a room, send the code, and everyone sees each
            change the moment it happens.
          </p>
          <LandingForm />
        </section>

        <section className="hidden lg:block">
          <HeroBoard />
        </section>
      </div>

      <footer className="pb-2 text-sm text-ink-faint">
        Boards live in memory and are cleared an hour after the last person leaves.
      </footer>
    </main>
  );
}
