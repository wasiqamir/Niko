"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { clearWorkspace } from "@/components/workspace-cache";

const nav = [
  { id: "home", label: "Home" },
  { id: "features", label: "Features" },
  { id: "pricing", label: "Pricing" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const;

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
  const [panel, setPanel] = useState<(typeof nav)[number]["id"]>("home");
  const dark = theme === "dark";
  const ink = dark ? "text-[#f6f3ff]" : "text-[#1a1333]";
  const muted = dark ? "text-[#c8c2de]" : "text-[#6f6a8d]";
  const card = dark ? "border-[#3a3260] bg-[#221c3c] text-[#f6f3ff]" : "border-white bg-white text-[#1a1333]";
  const line = dark ? "border-[#3a3260]" : "border-[#efeaff]";

  useEffect(() => {
    setTheme(window.localStorage.getItem("niko-theme") === "dark" ? "dark" : "light");
  }, []);

  useEffect(() => {
    const order = ["home", "features", "about", "pricing", "contact"] as const;
    const hash = window.location.hash.slice(1);
    if ((order as readonly string[]).includes(hash) && hash !== "home") {
      const node = document.getElementById(hash);
      if (node) {
        const header = document.querySelector("header")?.getBoundingClientRect().height ?? 72;
        const top = node.getBoundingClientRect().top + window.scrollY - header - 16;
        window.scrollTo(0, Math.max(0, top));
      }
    }
    function publish(current: (typeof order)[number]) {
      setPanel(current);
      if (window.location.pathname !== "/") return;
      const next = current === "home" ? "/" : `/#${current}`;
      if (`${window.location.pathname}${window.location.hash}` === next) return;
      window.history.replaceState(window.history.state, "", next);
    }
    function onScroll() {
      const line = 120;
      let current: (typeof order)[number] = "home";
      for (const id of order) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top <= line) current = id;
      }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48;
      publish(atEnd ? "contact" : current);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function chooseTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    window.localStorage.setItem("niko-theme", next);
  }

  function show(next: string) {
    const menuWasOpen = open;
    setOpen(false);
    if (next === "home" || next === "features" || next === "pricing" || next === "about" || next === "contact") setPanel(next);
    const run = () => {
      if (next === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const node = document.getElementById(next);
      if (!node) return;
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 72;
      const top = node.getBoundingClientRect().top + window.scrollY - header - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };
    if (menuWasOpen) requestAnimationFrame(() => requestAnimationFrame(run));
    else run();
  }

  return (
    <div data-theme={theme} className="niko-landing relative min-h-screen overflow-x-clip font-[family-name:var(--font-jakarta)] text-[#1c1733]">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className={`absolute -left-24 top-10 h-72 w-72 rounded-full blur-3xl ${dark ? "bg-[#3a2a78]/40" : "bg-[#d9ccff]/70"}`} />
        <div className={`absolute right-[-4rem] top-0 h-80 w-80 rounded-full blur-3xl ${dark ? "bg-[#2a1860]/50" : "bg-[#c4b5fd]/50"}`} />
      </div>

      <header className="sticky top-0 z-50">
        <div className="flex h-[72px] w-full items-center px-4 sm:px-6 lg:px-8">
          <button type="button" className="inline-flex items-center gap-2.5 text-[17px] font-extrabold tracking-tight" onClick={() => show("home")}>
            <Mark />
            Niko
          </button>
          <nav className={`absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 text-[13.5px] font-semibold lg:flex ${muted}`} aria-label="Page">
            {nav.map((item) => (
              <button key={item.id} type="button" onClick={() => show(item.id)} className={`rounded-full px-3 py-1.5 transition ${panel === item.id ? "bg-[#efe9ff] text-[#6d4dff]" : dark ? "hover:text-white" : "hover:text-[#1c1733]"}`}>
                {item.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            {signedIn ? (
              <form action={logout} className="hidden sm:block" onSubmit={() => { window.sessionStorage.removeItem("niko-stay"); clearWorkspace(); }}>
                <button type="submit" className="px-2 text-[13.5px] font-semibold text-[#8a86a3] hover:text-[#1c1733]">
                  Sign out
                </button>
              </form>
            ) : (
              <Link href="/signin" className="hidden px-2 text-[13.5px] font-semibold text-[#8a86a3] hover:text-[#1c1733] sm:inline lg:hidden">
                Log in
              </Link>
            )}
            <button
              type="button"
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              onClick={chooseTheme}
              className={`mr-2 grid h-11 w-11 place-items-center rounded-full shadow-sm ${dark ? "bg-[#221c3c] text-[#ffd56a]" : "bg-white text-[#6d4dff]"}`}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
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
          <nav className={`border-t px-4 py-3 lg:hidden ${dark ? "border-[#3a3260] bg-[#161226]" : "border-[#efeaff] bg-white"}`} aria-label="Mobile">
            {nav.map((item) => (
              <button key={item.id} type="button" onClick={() => show(item.id)} className={`block w-full rounded-xl px-3 py-3 text-left text-sm font-semibold ${panel === item.id ? "text-[#6d4dff]" : ""}`}>{item.label}</button>
            ))}
            {signedIn ? (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold">Dashboard</Link>
                <form action={logout} onSubmit={() => { window.sessionStorage.removeItem("niko-stay"); clearWorkspace(); }}>
                  <button type="submit" className="block w-full rounded-xl px-3 py-3 text-left text-sm font-semibold">Sign out</button>
                </form>
              </>
            ) : (
              <Link href="/signin" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm font-semibold">Log in</Link>
            )}
          </nav>
        ) : null}
      </header>

      <main id="top">
        <section id="home" className="grid w-full items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:py-12">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white px-3.5 py-2 text-[12px] font-semibold text-[#6d4dff] shadow-[0_8px_20px_rgb(109_77_255_/_0.08)]">
              <Spark />
              Meetings that stay calm
            </p>
            <h1 className={`mt-5 text-[clamp(2.4rem,6.2vw,4.2rem)] font-extrabold leading-[1.08] tracking-[-0.035em] ${ink}`}>
              Plan. Meet.
              <span className="mt-2 block text-[#6d4dff]">Achieve.</span>
            </h1>
            <p className={`mt-6 max-w-[32rem] text-[17px] leading-8 ${muted}`}>
              Host a 15-minute room with video, chat, and files. Guests join from a link. You keep the dashboard.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={signedIn ? "/dashboard" : "/signup"} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#6d4dff] px-6 text-[14px] font-bold text-white shadow-[0_12px_28px_rgb(109_77_255_/_0.32)] transition hover:-translate-y-0.5 sm:w-auto">
                {signedIn ? "Open dashboard" : "Start for Free"}
                <Arrow />
              </Link>
              <button type="button" onClick={() => show("how")} className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border px-5 text-[14px] font-bold shadow-sm transition hover:-translate-y-0.5 sm:w-auto ${dark ? "border-[#3a3260] bg-[#221c3c] text-[#f6f3ff]" : "border-[#ece8f6] bg-white text-[#1a1333]"}`}>
                See how it works
              </button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {faces.map((src, index) => (
                    <img key={`${src}-${index}`} src={src} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover" />
                  ))}
                </div>
                <p className={`text-[13.5px] leading-5 ${muted}`}>
                  Trusted by
                  <span className={`block font-extrabold ${ink}`}>50K+ teams</span>
                </p>
              </div>
              <div className="hidden h-8 w-px bg-[#efeaff] sm:block" />
              <ul className={`flex gap-4 text-[12.5px] font-bold ${ink}`}>
                <li>15-min rooms</li>
                <li>HD video</li>
                <li>Live chat</li>
              </ul>
            </div>
          </div>

          <div id="preview" className="relative min-w-0">
            <div className="rounded-[28px] bg-gradient-to-br from-[#6d4dff] via-[#8d74ff] to-[#d8c7ff] p-px shadow-[0_30px_70px_rgb(109_77_255_/_0.18)]">
              <div className="rounded-[27px] bg-white p-4 sm:p-5">
                <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.85fr)]">
                  <article className="overflow-hidden rounded-[22px] bg-[#1c1733] text-white">
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <p className="inline-flex items-center gap-2 text-[12px] font-bold">
                        <span className="h-2 w-2 rounded-full bg-[#3dcb8a]" />
                        Live · Design Review
                      </p>
                      <p className="text-[11px] font-semibold text-white/60">15 minutes</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 px-3">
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
                  <article className={`flex flex-col rounded-[22px] p-4 ${dark ? "bg-[#2a2448]" : "bg-[#f4f0ff]"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-[14px] font-extrabold ${ink}`}>Today</p>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#6d4dff]">3 meetings</span>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {[
                        ["Design Review", "10:00 AM", "bg-[#6d4dff]"],
                        ["Team Sync", "02:00 PM", "bg-[#3b82f6]"],
                        ["Project Update", "04:30 PM", "bg-[#22c55e]"],
                      ].map(([title, time, dot]) => (
                        <li key={title} className={`rounded-2xl px-3 py-2.5 ${dark ? "bg-[#161226]" : "bg-white"}`}>
                          <span className={`flex items-center gap-2 text-[13px] font-bold ${ink}`}>
                            <i className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                            {title}
                          </span>
                          <span className="mt-0.5 block pl-3.5 text-[11px] font-semibold text-[#9a95b2]">{time}</span>
                        </li>
                      ))}
                    </ul>
                    <p className={`mt-auto pt-4 text-[12px] font-semibold ${muted}`}>Guests join with one link.</p>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Trusted by leading teams" className={`w-full border-y px-4 py-8 sm:px-6 lg:px-8 ${line}`}>
          <p className="text-center text-[11px] font-semibold tracking-[0.18em] text-[#a7a2bb] uppercase">Trusted by leading teams</p>
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-10 gap-y-5 text-[#9b97ad]">
            {["Google", "Microsoft", "Notion", "Adobe", "GitHub", "Figma"].map((name) => (
              <li key={name}>
                <Brand name={name} />
              </li>
            ))}
          </ul>
        </section>

        <section className="relative w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div id="features">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">Powerful features</p>
            <h2 className={`mt-3 text-[clamp(1.8rem,4vw,3rem)] font-extrabold leading-[1.15] tracking-[-0.03em] ${ink}`}>
              Everything you need for modern collaboration
            </h2>
            <p className={`mt-4 text-[16px] leading-7 ${muted}`}>From smart scheduling to seamless video calls, Niko makes teamwork effortless.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className={`rounded-[24px] border p-7 shadow-[0_16px_40px_rgb(109_77_255_/_0.06)] transition duration-300 hover:-translate-y-1 ${card}`}>
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${feature.tint}`}>
                  <FeatureIcon name={feature.icon} />
                </span>
                <h3 className="mt-5 text-[17px] font-extrabold">{feature.title}</h3>
                <p className={`mt-2 text-[15px] leading-7 ${muted}`}>{feature.body}</p>
                <Link href={feature.href} className="mt-5 inline-flex items-center gap-1 text-[14px] font-bold text-[#6d4dff]">
                  Learn more <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
          </div>
        </section>

        <section className="grid w-full items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-14">
          <img src="/landing/laptop.jpg" alt="Laptop ready for a Niko video call" className="mx-auto w-full max-w-xl rounded-[28px] object-cover lg:max-w-none" />
          <div id="how" className="min-w-0">
            <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">Simple process</p>
            <h2 className={`mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-[1.15] tracking-[-0.03em] ${ink}`}>Get started in three easy steps</h2>
            <p className={`mt-4 text-[16px] leading-7 ${muted}`}>Set up, invite, and meet. Each step takes a moment.</p>
            <ol className="mt-10 space-y-6">
              {steps.map((step) => (
                <li key={step.n}>
                  <Link href={step.href} className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#6d4dff] text-sm font-extrabold text-white">
                      {step.n}
                    </span>
                    <span className="pt-1">
                      <span className="block text-[16px] font-extrabold">{step.title}</span>
                      <span className={`mt-1 block text-[15px] leading-6 ${muted}`}>{step.body}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div id="about" className="grid gap-4 lg:grid-cols-3">
            <article className={`rounded-[24px] border p-6 sm:p-8 lg:col-span-3 ${card}`}>
              <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">About Niko</p>
              <h2 className="mt-3 text-[clamp(1.8rem,4vw,2.8rem)] font-extrabold leading-[1.15] tracking-[-0.03em]">Short meetings, clearly run</h2>
              <p className={`mt-4 max-w-3xl text-[16px] leading-8 ${muted}`}>
                Niko is a meeting app for 15-minute rooms. A host opens the room, guests join from a link, and everyone can use video, chat, and files. Times stay on Pakistan Standard Time, and a room holds up to 8 people including the host.
              </p>
            </article>
            {[
              ["For hosts", "Create a room, set the start time, and choose whether you join with the camera and microphone on."],
              ["For guests", "Open the link, enter a name, and join. A Niko account is optional."],
              ["For the account", "The dashboard keeps upcoming meetings, the time you actually spent, and your settings in one place."],
            ].map(([title, body]) => (
              <article key={title} className={`rounded-[24px] border p-7 ${card}`}>
                <h3 className="text-[17px] font-extrabold">{title}</h3>
                <p className={`mt-3 text-[15px] leading-7 ${muted}`}>{body}</p>
              </article>
            ))}
          </div>
          <div className="mx-auto mt-14 max-w-3xl text-center">
            <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">What our users say</p>
            <h2 className={`mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-[1.15] tracking-[-0.03em] ${ink}`}>Loved by professionals worldwide</h2>
            <p className={`mt-4 text-[16px] leading-7 ${muted}`}>Join thousands of happy users who trust Niko for their meetings.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {quotes.map((item) => (
              <figure key={item.name} className={`rounded-[24px] border p-7 shadow-[0_16px_40px_rgb(109_77_255_/_0.06)] ${card}`}>
                <div className={`font-serif text-4xl leading-none ${dark ? "text-[#6d5cff]" : "text-[#ddd4ff]"}`}>“</div>
                <blockquote className="mt-3 text-[15.5px] leading-7">{item.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <img src={item.photo} alt="" className="h-11 w-11 rounded-full object-cover" />
                  <span className="min-w-0">
                    <span className="block text-sm font-extrabold">{item.name}</span>
                    <span className={`block text-xs ${muted}`}>{item.role}</span>
                  </span>
                  <span className="ml-auto shrink-0 text-[12px] tracking-widest text-[#f5b942]" aria-label="5 stars">★★★★★</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div id="pricing">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">Pricing</p>
            <h2 className={`mt-3 text-[clamp(1.8rem,4vw,2.8rem)] font-extrabold leading-[1.15] tracking-[-0.03em] ${ink}`}>Simple, transparent pricing</h2>
            <p className={`mt-4 text-[16px] leading-7 ${muted}`}>Start for free. Pro and Business stay on this page until they open.</p>
          </div>
          <div className="mt-8 grid items-stretch gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3 xl:items-center">
            <PriceCard dark={dark} name="Free" audience="Perfect for individuals" price="$0" items={["15-minute rooms", "HD video calls", "Up to 8 people"]} cta="Get Started" href="/signup" />
            <PriceCard dark={dark} name="Pro" audience="For growing teams" price="$9" items={["Recordings", "More room for hosted meetings", "Priority support"]} cta="Start Pro Trial" href="/signup" popular />
            <PriceCard dark={dark} name="Business" audience="For organizations" price="$19" items={["Everything in Pro", "Dedicated support", "Custom solutions"]} cta="Contact Sales" onPick={() => show("contact")} />
          </div>
          </div>
        </section>

        <section className="w-full px-4 py-6 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-r from-[#24124f] via-[#4a22c4] to-[#7a4dff] px-7 py-12 text-white shadow-[0_24px_50px_rgb(60_30_160_/_0.28)] sm:px-12 sm:py-14">
            <div className="absolute -right-10 top-0 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="max-w-xl text-[1.75rem] font-extrabold leading-[1.2] tracking-[-0.03em] sm:text-[2.2rem]">
                  Ready to transform the way you meet and collaborate?
                </h2>
                <p className="mt-3 text-[16px] leading-7 text-white/75">Join Niko today and experience the future of work.</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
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

        <section className="w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div id="contact">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[12px] font-bold tracking-[0.18em] text-[#6d4dff] uppercase">Contact</p>
            <h2 className={`mt-3 text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold leading-[1.15] tracking-[-0.03em] ${ink}`}>Talk to Niko</h2>
            <p className={`mt-4 text-[16px] leading-8 ${muted}`}>For account help, a meeting that will not open, or a question about Pro, write to Niko. Include the meeting name and the time you saw the problem.</p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <article className={`rounded-[24px] border p-7 text-center ${card}`}>
              <h3 className="text-[16px] font-extrabold">Email</h3>
              <a href="mailto:nikocalendarapp@gmail.com" className="mt-3 block text-[15px] font-bold break-all text-[#6d4dff]">nikocalendarapp@gmail.com</a>
            </article>
            <article className={`rounded-[24px] border p-7 text-center ${card}`}>
              <h3 className="text-[16px] font-extrabold">Meetings</h3>
              <p className={`mt-3 text-[15px] leading-7 ${muted}`}>Rooms are 15 minutes and use Pakistan Standard Time.</p>
            </article>
            <article className={`rounded-[24px] border p-7 text-center ${card}`}>
              <h3 className="text-[16px] font-extrabold">Help</h3>
              <p className={`mt-3 text-[15px] leading-7 ${muted}`}>Signed-in hosts can also open Help from the dashboard.</p>
            </article>
          </div>
          </div>
        </section>
      </main>

      <footer className={`border-t ${dark ? "border-[#3a3260] bg-[#161226]" : "border-[#efeaff] bg-white/80"}`}>
        <div className="grid w-full gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <button type="button" onClick={() => show("home")} className="inline-flex items-center gap-2.5 text-[18px] font-extrabold">
              <Mark />
              Niko
            </button>
            <p className={`mt-3 text-sm ${muted}`}>Plan. Meet. Achieve.</p>
          </div>
          <FooterColumn title="Product" links={[["Features", "features"], ["Pricing", "pricing"], ["Home", "home"]]} onShow={show} />
          <FooterColumn title="Company" links={[["About", "about"], ["Contact", "contact"], ["Log in", "/signin"]]} onShow={show} />
          <FooterColumn title="Resources" links={[["Help", "contact"], ["About Niko", "about"], ["Get started", "/signup"]]} onShow={show} />
        </div>
        <div className={`flex w-full flex-col gap-4 border-t px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 ${line}`}>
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

function PriceCard({ name, audience, price, items, cta, href, onPick, popular = false, dark = false }: { name: string; audience: string; price: string; items: string[]; cta: string; href?: string; onPick?: () => void; popular?: boolean; dark?: boolean }) {
  const actionClass = `mt-7 inline-flex h-11 items-center justify-center rounded-full text-sm font-bold transition hover:-translate-y-0.5 ${popular ? "bg-[#6d4dff] text-white" : dark ? "border border-[#5b4d93] text-[#f6f3ff]" : "border border-[#e4def8] hover:border-[#6d4dff]"}`;
  return (
    <article className={`relative flex h-full flex-col rounded-[24px] p-6 shadow-[0_16px_40px_rgb(109_77_255_/_0.07)] sm:p-7 ${popular ? "border-2 border-[#6d4dff] xl:-mt-3 xl:mb-3" : dark ? "border border-[#3a3260]" : "border border-[#efeaff]"} ${dark ? "bg-[#221c3c] text-[#f6f3ff]" : "bg-white text-[#1a1333]"}`}>
      {popular ? <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#6d4dff] px-3 py-1 text-[11px] font-extrabold text-white">Most Popular</span> : null}
      <h3 className="text-[18px] font-extrabold">{name}</h3>
      <p className={`mt-1 text-sm ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>{audience}</p>
      <p className="mt-4 text-[2.7rem] font-extrabold leading-none tracking-tight">
        {price}
        <span className={`text-base font-semibold ${dark ? "text-[#c8c2de]" : "text-[#8a84a6]"}`}>/month</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 text-sm font-medium">
        {items.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-[#22c55e] text-[10px] text-white">✓</span>
            {item}
          </li>
        ))}
      </ul>
      {onPick ? (
        <button type="button" onClick={onPick} className={actionClass}>{cta}</button>
      ) : (
        <Link href={href ?? "/signup"} className={actionClass}>{cta}</Link>
      )}
    </article>
  );
}

function FooterColumn({ title, links, onShow }: { title: string; links: [string, string][]; onShow: (id: string) => void }) {
  return (
    <div>
      <h2 className="text-sm font-extrabold">{title}</h2>
      <ul className="mt-3 space-y-2.5 text-sm text-[#8a84a6]">
        {links.map(([label, href]) => (
          <li key={label}>
            {href.startsWith("/") ? (
              <Link href={href} className="transition hover:text-[#6d4dff]">{label}</Link>
            ) : (
              <button type="button" onClick={() => onShow(href)} className="transition hover:text-[#6d4dff]">{label}</button>
            )}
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

function MoonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.5 2.8a8.2 8.2 0 1 0 5.7 12.6A7.4 7.4 0 0 1 15.5 2.8z" fill="#6d4dff" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="#ffd56a" />
      <g stroke="#ffd56a" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
      </g>
    </svg>
  );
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
