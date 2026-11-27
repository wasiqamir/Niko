"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";

const nav = [
  { href: "#top", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#pricing", label: "Pricing" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

const features = [
  { title: "Smart Scheduling", body: "Book meetings in minutes across different time zones.", href: "/meetings", tint: "bg-[#efe9ff] text-[#6d4dff]", icon: "calendar" },
  { title: "HD Video Calls", body: "Crystal-clear and reliable video meetings.", href: "/meetings", tint: "bg-[#e7f3ff] text-[#3b82f6]", icon: "video" },
  { title: "Team Collaboration", body: "Work together and boost your team's efficiency.", href: "/signup", tint: "bg-[#e8f8ef] text-[#22a06b]", icon: "users" },
  { title: "Instant Reminders", body: "Never miss an important meeting again.", href: "/signup", tint: "bg-[#fff1e6] text-[#f59a3a]", icon: "bell" },
  { title: "Enterprise-Grade Security", body: "Your data and meetings are always protected.", href: "/signup", tint: "bg-[#ecebff] text-[#5b5ce6]", icon: "shield" },
  { title: "File Sharing", body: "Share documents and files during meetings.", href: "/meetings#host", tint: "bg-[#ffe9f1] text-[#e2558f]", icon: "file" },
] as const;

const steps = [
  { n: "1", title: "Create Account", body: "Sign up free in seconds.", href: "/signup" },
  { n: "2", title: "Book a Meeting", body: "Choose a time that works.", href: "/meetings" },
  { n: "3", title: "Start Meeting", body: "Join and collaborate.", href: "/meetings" },
];

const quotes = [
  { quote: "Niko has completely transformed how our team collaborates. Super easy to use and incredibly reliable.", name: "Sarah Johnson", role: "Product Designer", photo: "/landing/sarah.jpg" },
  { quote: "Simple, powerful, and beautiful. Niko is exactly what we needed.", name: "David Kim", role: "CEO, TechNova", photo: "/landing/david.jpg" },
  { quote: "The best meeting platform we've tried. Highly recommended.", name: "Emily Davis", role: "Designer", photo: "/landing/emily.jpg" },
];

const faces = ["/landing/call-1.jpg", "/landing/call-2.jpg", "/landing/call-3.jpg", "/landing/call-4.jpg"];

export function LandingPage({ signedIn = false }: { signedIn?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchId = useId();

  function toggleTheme() {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }

  return (
    <div data-theme={theme} className="niko-landing relative min-h-screen overflow-x-clip font-[family-name:var(--font-jakarta)] text-[#1c1733]">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#d9ccff]/70 blur-3xl" />
        <div className="absolute right-[-4rem] top-0 h-80 w-80 rounded-full bg-[#c4b5fd]/50 blur-3xl" />
        <div className="absolute bottom-40 left-1/3 h-64 w-64 rounded-full bg-white/80 blur-3xl" />
      </div>

      <header className="sticky top-0 z-50">
        <div className="mx-auto flex h-[72px] w-full max-w-none items-center px-4 sm:px-6 lg:px-8">
          <Link href="#top" className="inline-flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight" onClick={() => setOpen(false)}>
            <Mark />
            Niko
          </Link>
          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 text-[13.5px] font-semibold text-[#8a86a3] lg:flex" aria-label="Page">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className={`rounded-full px-3 py-1.5 transition hover:text-[#1c1733] ${item.label === "Home" ? "bg-[#efe9ff] text-[#6d4dff]" : ""}`}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            {signedIn ? (
              <form action={logout} className="hidden sm:block">
                <button type="submit" className="px-2 text-[13.5px] font-semibold text-[#8a86a3] hover:text-[#1c1733]">
                  Sign out
                </button>
              </form>
            ) : (
              <Link href="/login" className="hidden px-2 text-[13.5px] font-semibold text-[#8a86a3] hover:text-[#1c1733] sm:inline lg:hidden">
                Log in
              </Link>
            )}
            {searchOpen ? (
              <form action="/book" className="hidden sm:block" role="search">
                <label htmlFor={searchId} className="sr-only">Search a host email</label>
                <input id={searchId} name="email" type="email" required placeholder="Host email" className="h-10 w-40 rounded-full border border-[#ece7ff] bg-white px-3 text-sm outline-none focus:border-[#6d4dff]" />
              </form>
            ) : null}
            <IconButton label={searchOpen ? "Hide search" : "Search a host"} onClick={() => setSearchOpen((value) => !value)}>
              <SearchIcon />
            </IconButton>
            <IconButton label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} onClick={toggleTheme}>
              {theme === "light" ? <MoonIcon /> : <SunIcon />}
            </IconButton>
            {signedIn ? (
              <Link href="/dashboard" className="inline-flex h-10 items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white shadow-[0_8px_18px_rgb(109_77_255_/_0.35)] transition hover:-translate-y-0.5">
                Dashboard
              </Link>
            ) : (
              <Link href="/signup" className="inline-flex h-10 items-center rounded-full bg-[#6d4dff] px-4 text-[13px] font-bold text-white shadow-[0_8px_18px_rgb(109_77_255_/_0.35)] transition hover:-translate-y-0.5">
                Get Started
              </Link>
            )}
            <button type="button" className="grid h-10 w-10 place-items-center lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
        {open ? (
          <nav className="border-t border-[#efeaff] bg-white px-4 py-3 lg:hidden" aria-label="Mobile">
            {nav.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold">{item.label}</a>
            ))}
            {signedIn ? (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold">Dashboard</Link>
                <form action={logout}>
                  <button type="submit" className="block w-full rounded-xl px-3 py-3 text-left text-sm font-semibold">Sign out</button>
                </form>
              </>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold">Log in</Link>
            )}
          </nav>
        ) : null}
      </header>

      <main id="top">
        <section className="mx-auto grid w-full max-w-none items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 lg:px-10 lg:py-14">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white px-3 py-1.5 text-[12px] font-semibold text-[#6d4dff] shadow-[0_8px_20px_rgb(109_77_255_/_0.08)]">
              <Spark />
              Meetings that stay calm
            </p>
            <h1 className="mt-5 text-[2.7rem] font-extrabold leading-[0.95] tracking-[-0.045em] text-[#1a1333] sm:text-[3.6rem] lg:text-[4.4rem]">
              Plan. Meet.
              <span className="mt-1 block text-[#6d4dff]">Achieve.</span>
            </h1>
            <p className="mt-4 max-w-[34rem] text-[16px] leading-7 text-[#7b7696]">
              Host a 40-minute room with video, chat, and files. Guests join from a link. You keep the dashboard.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={signedIn ? "/dashboard" : "/signup"} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#6d4dff] px-6 text-[14px] font-bold text-white shadow-[0_12px_28px_rgb(109_77_255_/_0.32)] transition hover:-translate-y-0.5">
                {signedIn ? "Open dashboard" : "Start for Free"}
                <Arrow />
              </Link>
              <a href="#features" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#ece8f6] bg-white px-5 text-[14px] font-bold text-[#1a1333] shadow-sm transition hover:-translate-y-0.5">
                See how it works
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {faces.map((src, index) => (
                    <img key={`${src}-${index}`} src={src} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover" />
                  ))}
                </div>
                <p className="text-[13.5px] leading-5 text-[#7b7696]">
                  Trusted by
                  <span className="block font-extrabold text-[#1a1333]">50K+ teams</span>
                </p>
              </div>
              <div className="hidden h-8 w-px bg-[#efeaff] sm:block" />
              <ul className="flex gap-4 text-[12.5px] font-bold text-[#3a3458]">
                <li>40-min rooms</li>
                <li>HD video</li>
                <li>Live chat</li>
              </ul>
            </div>
          </div>

          <div id="preview" className="relative scroll-mt-24">
            <div className="rounded-[28px] bg-gradient-to-br from-[#6d4dff] via-[#8d74ff] to-[#d8c7ff] p-px shadow-[0_30px_70px_rgb(109_77_255_/_0.18)]">
              <div className="rounded-[27px] bg-white p-3 sm:p-4">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.85fr)]">
                  <article className="overflow-hidden rounded-[22px] bg-[#1c1733] text-white">
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <p className="inline-flex items-center gap-2 text-[12px] font-bold">
                        <span className="h-2 w-2 rounded-full bg-[#3dcb8a]" />
                        Live · Design Review
                      </p>
                      <p className="text-[11px] font-semibold text-white/60">40 minutes</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 px-3">
                      {faces.map((src, index) => (
                        <div key={`call-${index}`} className="relative overflow-hidden rounded-2xl">
                          <img src={src} alt="" className="aspect-[4/3] w-full object-cover object-[center_18%]" />
                          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-bold">{["Ayesha", "Omar", "Sara", "Leo"][index]}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-2 px-3 py-3">
                      <CallButton label="Microphone"><MicIcon /></CallButton>
                      <CallButton label="Camera"><CamIcon /></CallButton>
                      <CallButton label="Share screen"><ShareIcon white /></CallButton>
                      <CallButton label="Leave" danger><PhoneIcon /></CallButton>
                    </div>
                  </article>
                  <article className="flex flex-col rounded-[22px] bg-[#f4f0ff] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] font-extrabold text-[#1a1333]">Today</p>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#6d4dff]">3 meetings</span>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {[
                        ["Design Review", "10:00 AM", "bg-[#6d4dff]"],
                        ["Team Sync", "02:00 PM", "bg-[#3b82f6]"],
                        ["Project Update", "04:30 PM", "bg-[#22c55e]"],
                      ].map(([title, time, dot]) => (
                        <li key={title} className="rounded-2xl bg-white px-3 py-2.5">
                          <span className="flex items-center gap-2 text-[13px] font-bold text-[#1a1333]">
                            <i className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                            {title}
                          </span>
                          <span className="mt-0.5 block pl-3.5 text-[11px] font-semibold text-[#9a95b2]">{time}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-auto pt-4 text-[12px] font-semibold text-[#7b7696]">Guests join with one link.</p>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Trusted by leading teams" className="mx-auto w-full max-w-none px-4 pt-8 pb-4 sm:px-6 lg:px-8">
          <p className="text-center text-[11px] font-semibold tracking-[0.16em] text-[#a7a2bb] uppercase">Trusted by leading teams</p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-[#9b97ad]">
            {["Google", "Microsoft", "Notion", "Adobe", "GitHub", "Figma"].map((name) => (
              <li key={name}>
                <Brand name={name} />
              </li>
            ))}
          </ul>
        </section>

        <section id="features" className="relative mx-auto w-full max-w-none scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8">
          <Plane className="absolute left-2 top-16 hidden text-[#b9a6ff] lg:block" />
          <CalendarBadge className="absolute right-6 top-10 hidden lg:grid" />
          <div className="mx-auto max-w-[680px] text-center">
            <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">Powerful features</p>
            <h2 className="mt-3 text-[2.35rem] font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-[3rem]">
              Everything You Need for
              <span className="block">Modern Collaboration</span>
            </h2>
            <p className="mt-3 text-[15px] text-[#6f6a8d]">From smart scheduling to seamless video calls, Niko makes teamwork effortless.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-[22px] border border-white bg-white p-6 shadow-[0_16px_40px_rgb(109_77_255_/_0.06)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_50px_rgb(109_77_255_/_0.12)]">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${feature.tint}`}>
                  <FeatureIcon name={feature.icon} />
                </span>
                <h3 className="mt-4 text-[16px] font-extrabold">{feature.title}</h3>
                <p className="mt-1.5 min-h-12 text-[13.5px] leading-6 text-[#6f6a8d]">{feature.body}</p>
                <Link href={feature.href} className="mt-3 inline-flex items-center gap-1 text-[13.5px] font-bold text-[#6d4dff]">
                  Learn more <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto grid w-full max-w-none scroll-mt-24 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
          <img src="/landing/laptop.jpg" alt="Laptop ready for a Niko video call" className="mx-auto w-full max-w-[520px] lg:max-w-none" />
          <div>
            <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">Simple process</p>
            <h2 className="mt-2 text-[2.2rem] font-extrabold leading-tight tracking-[-0.04em] sm:text-[2.7rem]">Get Started in 3 Easy Steps</h2>
            <p className="mt-2 text-[15px] text-[#6f6a8d]">Set up, invite, and meet — it’s that simple.</p>
            <ol className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-start">
              {steps.map((step, index) => (
                <li key={step.n} className="flex flex-1 items-start gap-3 sm:block">
                  <div className="flex items-center sm:block">
                    <Link href={step.href} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#6d4dff] text-sm font-extrabold text-white shadow-lg shadow-violet-500/30">
                      {step.n}
                    </Link>
                    {index < steps.length - 1 ? <span className="mx-3 hidden text-[#c4bddc] sm:inline" aria-hidden="true">→</span> : null}
                  </div>
                  <Link href={step.href} className="block sm:mt-3">
                    <span className="block text-[15px] font-extrabold">{step.title}</span>
                    <span className="mt-1 block text-[13px] leading-5 text-[#6f6a8d]">{step.body}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="about" className="relative mx-auto w-full max-w-none scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
          <span className="pointer-events-none absolute left-2 top-8 hidden font-serif text-8xl leading-none text-[#ddd4ff] lg:block" aria-hidden="true">“</span>
          <span className="pointer-events-none absolute right-2 bottom-6 hidden rotate-180 font-serif text-8xl leading-none text-[#ddd4ff] lg:block" aria-hidden="true">“</span>
          <div className="mx-auto max-w-[680px] text-center">
            <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">What our users say</p>
            <h2 className="mt-3 text-[2.2rem] font-extrabold tracking-[-0.04em] sm:text-[2.8rem]">Loved by Professionals Worldwide</h2>
            <p className="mt-3 text-[15px] text-[#6f6a8d]">Join thousands of happy users who trust Niko for their meetings.</p>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {quotes.map((item) => (
              <figure key={item.name} className="rounded-[22px] border border-white bg-white p-6 shadow-[0_16px_40px_rgb(109_77_255_/_0.06)] transition duration-300 hover:-translate-y-1.5">
                <div className="font-serif text-5xl leading-none text-[#ddd4ff]">“</div>
                <blockquote className="mt-1 text-[14.5px] leading-7 text-[#2c2748]">{item.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <img src={item.photo} alt="" className="h-11 w-11 rounded-full object-cover" />
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold">{item.name}</span>
                    <span className="block text-xs text-[#8a84a6]">{item.role}</span>
                  </span>
                  <span className="ml-auto text-[12px] tracking-widest text-[#f5b942]" aria-label="5 stars">★★★★★</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="pricing" className="mx-auto w-full max-w-none scroll-mt-24 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[560px] text-center">
            <p className="text-[12px] font-bold tracking-[0.16em] text-[#6d4dff] uppercase">Pricing</p>
            <h2 className="mt-3 text-[2.2rem] font-extrabold tracking-[-0.04em] sm:text-[2.8rem]">Simple, Transparent Pricing</h2>
            <p className="mt-3 text-[15px] text-[#6f6a8d]">Start for free, upgrade — it’s that simple.</p>
          </div>
          <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3 lg:items-center">
            <PriceCard name="Free" audience="Perfect for individuals" price="$0" items={["Unlimited meetings", "HD video calls", "Basic features"]} cta="Get Started" href="/signup" />
            <PriceCard name="Pro" audience="For growing teams" price="$9" items={["Team collaboration", "Advanced features", "Priority support"]} cta="Start Pro Trial" href="/signup" popular />
            <PriceCard name="Business" audience="For organizations" price="$19" items={["Everything in Pro", "Dedicated support", "Custom solutions"]} cta="Contact Sales" href="#contact" />
          </div>
        </section>

        <section className="mx-auto w-full max-w-none px-4 py-12 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#24124f] via-[#4a22c4] to-[#7a4dff] px-6 py-10 text-white shadow-[0_24px_50px_rgb(60_30_160_/_0.28)] sm:px-10 sm:py-12">
            <div className="absolute -right-10 top-0 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="max-w-xl text-[1.85rem] font-extrabold leading-tight tracking-[-0.03em] sm:text-[2.15rem]">
                  Ready to transform the way you meet and collaborate?
                </h2>
                <p className="mt-2 text-[15px] text-white/75">Join Niko today and experience the future of work.</p>
              </div>
              <div className="flex items-center gap-4">
                <Link href="/signup" className="inline-flex h-12 items-center rounded-full bg-[#ffffff] px-6 text-sm font-extrabold text-[#4c2ad6] transition hover:-translate-y-0.5">
                  Get Started Free
                </Link>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-white" aria-hidden="true">
                  <CamIcon />
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-24 border-t border-[#efeaff] bg-white/80">
        <div className="mx-auto grid w-full max-w-none gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <Link href="#top" className="inline-flex items-center gap-2.5 text-[18px] font-extrabold">
              <Mark />
              Niko
            </Link>
            <p className="mt-3 text-sm text-[#8a84a6]">Plan. Meet. Achieve.</p>
          </div>
          <FooterColumn title="Product" links={[["Features", "#features"], ["Pricing", "#pricing"], ["Changelog", "#features"]]} />
          <FooterColumn title="Company" links={[["About", "#about"], ["Log in", "/login"], ["Contact", "#contact"]]} />
          <FooterColumn title="Resources" links={[["Blog", "#features"], ["Help Center", "#how"], ["Privacy Policy", "#privacy"]]} />
        </div>
        <div className="mx-auto flex w-full max-w-none flex-col gap-4 border-t border-[#efeaff] px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p id="privacy" className="text-xs text-[#8a84a6]">© 2026 Niko. All rights reserved.</p>
          <div className="flex gap-2 text-[#6f6a8d]">
            <SocialLink href="https://x.com" label="X"><XIcon /></SocialLink>
            <SocialLink href="https://youtube.com" label="YouTube"><YouTubeIcon /></SocialLink>
            <SocialLink href="https://instagram.com" label="Instagram"><InstagramIcon /></SocialLink>
            <SocialLink href="https://linkedin.com" label="LinkedIn"><LinkedInIcon /></SocialLink>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PriceCard({ name, audience, price, items, cta, href, popular = false }: { name: string; audience: string; price: string; items: string[]; cta: string; href: string; popular?: boolean }) {
  return (
    <article className={`relative flex flex-col rounded-[26px] bg-white p-7 shadow-[0_16px_40px_rgb(109_77_255_/_0.07)] ${popular ? "border-2 border-[#6d4dff] lg:-mt-3 lg:mb-3 lg:py-9" : "border border-[#efeaff]"}`}>
      {popular ? <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#6d4dff] px-3 py-1 text-[11px] font-extrabold text-white">Most Popular</span> : null}
      <h3 className="text-[18px] font-extrabold">{name}</h3>
      <p className="mt-1 text-sm text-[#8a84a6]">{audience}</p>
      <p className="mt-4 text-[2.7rem] font-extrabold leading-none tracking-tight">
        {price}
        <span className="text-base font-semibold text-[#8a84a6]">/month</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 text-sm font-medium">
        {items.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-[#22c55e] text-[10px] text-white">✓</span>
            {item}
          </li>
        ))}
      </ul>
      <Link href={href} className={`mt-7 inline-flex h-11 items-center justify-center rounded-full text-sm font-bold transition hover:-translate-y-0.5 ${popular ? "bg-[#6d4dff] text-white shadow-[0_10px_22px_rgb(109_77_255_/_0.3)]" : "border border-[#e4def8] hover:border-[#6d4dff]"}`}>
        {cta}
      </Link>
    </article>
  );
}

function FooterColumn({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="text-sm font-extrabold">{title}</h2>
      <ul className="mt-3 space-y-2.5 text-sm text-[#8a84a6]">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href} className="transition hover:text-[#6d4dff]">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Brand({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[16px] font-bold tracking-tight text-[#9b97ad]">
      <BrandMark name={name} />
      {name}
    </span>
  );
}

function BrandMark({ name }: { name: string }) {
  if (name === "Google") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.5a6.5 6.5 0 1 0 4.4 11.2l-1.7-1.4A4.5 4.5 0 1 1 12.4 8H8V5.6h6.2A6.5 6.5 0 0 0 8 1.5z" fill="currentColor" />
      </svg>
    );
  }
  if (name === "Notion") {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="2" y="1.5" width="12" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.5 4.5h5M6 4.5v7l4-7v7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "Adobe") {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1.5l6.5 13h-3.1L8 8.2 4.6 14.5H1.5L8 1.5z" fill="currentColor" />
      </svg>
    );
  }
  if (name === "Microsoft") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="1" y="1" width="6" height="6" fill="#8d89a3" />
        <rect x="9" y="1" width="6" height="6" fill="#8d89a3" />
        <rect x="1" y="9" width="6" height="6" fill="#8d89a3" />
        <rect x="9" y="9" width="6" height="6" fill="#8d89a3" />
      </svg>
    );
  }
  if (name === "GitHub") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.34 1.9-1.29 2.74-1.02 2.74-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.86v2.76c0 .26.18.58.69.48A10 10 0 0 0 12 2z" />
      </svg>
    );
  }
  if (name === "Figma") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="6" cy="4" r="2.2" fill="#8d89a3" />
        <circle cx="10" cy="4" r="2.2" fill="#8d89a3" />
        <circle cx="6" cy="8" r="2.2" fill="#8d89a3" />
        <circle cx="10" cy="12" r="2.2" fill="#8d89a3" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 4.2v4.2l2.6 1.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-10 w-10 place-items-center rounded-full text-[#1c1733] transition hover:bg-white">
      {children}
    </button>
  );
}

function CallButton({ children, label, danger = false }: { children: ReactNode; label: string; danger?: boolean }) {
  return (
    <span aria-label={label} className={`grid h-7 w-7 place-items-center rounded-full ${danger ? "bg-[#ff4b5c]" : "bg-white/12"}`}>
      {children}
    </span>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <a href={href} aria-label={label} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full border border-[#efeaff] transition hover:-translate-y-0.5 hover:text-[#6d4dff]">
      {children}
    </a>
  );
}

function Mark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-gradient-to-br from-[#7c5cff] to-[#6d4dff] text-white shadow-[0_8px_16px_rgb(109_77_255_/_0.35)]">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="12" height="12" rx="3" stroke="white" strokeWidth="1.8" />
        <path d="M15 10.5l6-3v9l-6-3z" fill="white" />
      </svg>
    </span>
  );
}

function Plane({ className }: { className?: string }) {
  return (
    <svg className={className} width="46" height="46" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
      <path d="M6 34l52-20-16 42-12-14-10 8 3-16L6 34z" />
    </svg>
  );
}

function CalendarBadge({ className }: { className?: string }) {
  return (
    <span className={`h-14 w-14 place-items-center rounded-2xl bg-white text-[#6d4dff] shadow-[0_12px_30px_rgb(109_77_255_/_0.16)] ${className ?? ""}`} aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </svg>
    </span>
  );
}

function FeatureIcon({ name }: { name: string }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true as const };
  if (name === "calendar") return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
  if (name === "video") return <svg {...common}><rect x="3" y="6" width="12" height="12" rx="2" /><path d="M15 10l6-3v10l-6-3z" /></svg>;
  if (name === "users") return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.2" /></svg>;
  if (name === "bell") return <svg {...common}><path d="M6 16V10a6 6 0 1 1 12 0v6l1.5 2h-15z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>;
  if (name === "shield") return <svg {...common}><path d="M12 3l8 3v6c0 5-3.4 7.6-8 9-4.6-1.4-8-4-8-9V6z" /></svg>;
  return <svg {...common}><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></svg>;
}

function SearchIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
}
function MoonIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" /></svg>;
}
function SunIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2" /></svg>;
}
function Spark() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l1.6 6.2L20 10l-6.4 1.8L12 18l-1.6-6.2L4 10l6.4-1.8z" /></svg>;
}
function Arrow() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}
function MenuIcon({ open }: { open: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>;
}
function MicIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4" /></svg>;
}
function CamIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="7" width="12" height="10" rx="2" /><path d="M15 11l6-3v8l-6-3z" /></svg>;
}
function ShareIcon({ white = false }: { white?: boolean }) {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={white ? "white" : "currentColor"} strokeWidth="1.8" aria-hidden="true"><path d="M4 12v7h16v-7M12 3v12M8 7l4-4 4 4" /></svg>;
}
function PhoneIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" aria-hidden="true"><path d="M6 7c2 5 6 9 11 11l2-3-4-1-2 2a12 12 0 0 1-5-5l2-2-1-4z" /></svg>;
}
function XIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="2" /></svg>;
}
function YouTubeIcon() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 12.2s0-3.2-.4-4.6c-.2-.9-.9-1.6-1.8-1.8C19.2 5.4 12 5.4 12 5.4s-7.2 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.2 1 12.2s0 3.2.4 4.6c.2.9.9 1.6 1.8 1.8 1.6.4 8.8.4 8.8.4s7.2 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.4.4-4.6.4-4.6zM9.8 15.5v-6.6l6.2 3.3-6.2 3.3z" /></svg>;
}
function InstagramIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="12" cy="12" r="3.5" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" /></svg>;
}
function LinkedInIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 9h3v10H5zM6.5 4a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM11 9h2.8v1.4h.1c.4-.7 1.4-1.5 2.9-1.5 3.1 0 3.7 2 3.7 4.6V19h-3v-4.4c0-1 0-2.4-1.5-2.4s-1.7 1.1-1.7 2.3V19H11z" /></svg>;
}
