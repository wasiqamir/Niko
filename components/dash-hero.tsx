import Link from "next/link";

export function DashHero({ name }: { name: string }) {
  const first = name.trim().split(/\s+/)[0] || name;
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#6a4bff] via-[#7d5cff] to-[#b07cff] px-6 py-7 text-white sm:px-8">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-16 left-1/3 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute right-0 bottom-0 h-48 w-72 rounded-full bg-[#d8c7ff]/30 blur-2xl" />
      </div>
      <div className="relative grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.04em] sm:text-[2.45rem]">Welcome back, {first}!</h1>
          <p className="mt-2 max-w-md text-[14.5px] text-white/85">Plan your next meeting or check your upcoming sessions.</p>
          <Link href="/meetings" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-bold text-[#1c1733] shadow-lg">
            <VideoIcon />
            Create a Meeting
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <HeroLaptop />
      </div>
    </section>
  );
}

function HeroLaptop() {
  const faces = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];
  return (
    <div className="relative hidden h-[168px] lg:block" aria-hidden="true">
      <span className="absolute top-2 left-2 grid h-12 w-12 place-items-center rounded-2xl bg-[#6d4dff] text-white shadow-lg"><VideoIcon /></span>
      <div className="absolute top-4 right-6 w-[230px] rounded-t-2xl bg-[#241c3d] p-1.5 shadow-2xl">
        <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-xl">
          {faces.map((src) => (
            <img key={src} src={src} alt="" className="h-[62px] w-full object-cover" />
          ))}
        </div>
      </div>
      <div className="absolute right-4 bottom-6 h-2.5 w-[250px] rounded-b-md bg-[#d5d8e2]" />
      <div className="absolute right-10 bottom-4 h-1.5 w-[190px] rounded-b-lg bg-[#c5c9d4]" />
      <span className="absolute top-0 right-0 text-xl text-white/80">✦</span>
      <span className="absolute right-0 bottom-8 h-10 w-14 rotate-12 rounded-xl bg-[#c4b5fd]/80" />
    </div>
  );
}

function VideoIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="7" width="12" height="10" rx="2" /><path d="m15 11 6-3v8l-6-3z" /></svg>;
}
