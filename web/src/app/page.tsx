"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import "./landing.css";

const DATA: Record<string, [string, string, string][]> = {
  "3": [["Data Structures", "Unit 1–2", "★★★★★"], ["Digital Logic", "Full notes", "★★★★☆"], ["Discrete Maths", "Unit 3", "★★★★☆"]],
  "5": [["Operating Systems", "Unit 3", "★★★★★"], ["DBMS", "Unit 4", "★★★★☆"], ["Computer Networks", "Unit 1", "★★★★★"]],
  "6": [["Compiler Design", "Unit 2", "★★★★☆"], ["Machine Learning", "Unit 1–3", "★★★★★"], ["Cloud Computing", "Full notes", "★★★★☆"]],
};
const BRANCHES: [string, string][] = [["CSE", "Computer Science"], ["EE", "Electrical"], ["ME", "Mechanical"], ["CIVIL", "Civil"], ["CHEMICAL", "Chemical"]];
const QUIZ = ["Round Robin", "Shortest Job First", "FCFS"];
const QUIZ_OK = 1;

const Tick = () => (
  <svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#EFF6FF" /><path d="M4.6 8.2l2.2 2.2 4.6-4.8" stroke="#2563EB" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export default function LandingPage() {
  const { user, loading } = useAuth();
  const [sem, setSem] = useState("5");
  const [picked, setPicked] = useState<number | null>(null);
  const [nums, setNums] = useState([0, 0, 0]);
  const gate = (path: string) => (user ? path : "/auth");

  useEffect(() => {
    const els = document.querySelectorAll(".nh .reveal");
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
    // failsafe: never leave content hidden
    const t = setTimeout(() => els.forEach((el) => el.classList.add("in")), 3500);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);

  useEffect(() => {
    const target = [5, 3, 1], t0 = performance.now();
    let raf = 0;
    const f = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - p, 3);
      setNums(target.map((n) => Math.round(n * e)));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="nh">
      <div className="grain" aria-hidden="true" />
      <nav>
        <div className="wrap nav-in">
          <Link href="/" className="logo"><i />Noteshub</Link>
          <div className="links">
            <Link href={gate("/dashboard/library")}>Library</Link>
            <Link href={gate("/dashboard/ai-tools")}>AI Studio</Link>
            <Link href={gate("/dashboard/circles")}>Study Circles</Link>
            <Link href={gate("/dashboard/planner")}>Planner</Link>
            <Link href={gate("/dashboard/focus")}>Focus</Link>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {loading ? null : user ? (
              <Link className="btn dark" href="/dashboard">Dashboard</Link>
            ) : (
              <>
                <Link className="btn line" href="/signin">Sign in</Link>
                <Link className="btn dark" href="/signup">Get started free</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main>
        <div className="wrap">
          <section className="hero">
            <div>
              <div className="pill rise" style={{ "--i": 0 } as React.CSSProperties}><b>New</b> AI Study Studio for any PDF</div>
              <h1 className="rise" style={{ "--i": 1 } as React.CSSProperties}>Messy notes in.<br />Exam-ready <span className="ink">stress</span> out.</h1>
              <p className="sub rise" style={{ "--i": 2 } as React.CSSProperties}>Noteshub is the verified semester library for engineering students: find the right notes, turn any PDF into a quiz or mock exam, and study with your circle.</p>
              <div className="cta rise" style={{ "--i": 3 } as React.CSSProperties}>
                <Link className="btn dark big" href={user ? "/dashboard/library?tab=browse" : "/signup"}>Start finding notes <span className="arr">→</span></Link>
                <a className="btn line big" href="#features">See what’s inside</a>
              </div>
              <div className="live rise" style={{ "--i": 4 } as React.CSSProperties}><span className="dot" />Real-time sync across laptop &amp; phone</div>
            </div>

            <div className="stage rise" style={{ "--i": 3 } as React.CSSProperties} aria-label="A handwritten note being scanned into a clean, searchable study card">
              <div className="sheet">
                <div className="layer raw" aria-hidden="true">
                  <svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMid meet">
                    <path className="hl" d="M30 214 L290 214" />
                    <path d="M30 52 q14-14 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t26 0" />
                    <path d="M30 86 q10-9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
                    <path d="M30 138 q9-9 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t14 0" />
                    <path d="M46 172 q8-8 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" />
                    <path d="M46 202 q9-8 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0" />
                    <path d="M46 232 q7-8 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0" />
                    <path className="x" d="M46 266 q8-8 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" /><path className="x" d="M44 262 L166 270" />
                    <path d="M30 322 L130 322 L130 392 L30 392 Z" /><path d="M42 340 L118 340 M42 356 L96 356 M42 372 L108 372" />
                    <circle cx="200" cy="356" r="30" /><path d="M200 356 L200 332 M200 356 L220 366" />
                    <path d="M260 340 L360 340 M260 358 L330 358 M260 376 L350 376" />
                    <path d="M300 430 q14-16 28 0 t28 0 t28 0" />
                  </svg>
                </div>
                <div className="layer clean">
                  <div className="tagrow"><span className="tag b">Sem 5</span><span className="tag v">Operating Systems</span><span className="tag g">Unit 3</span></div>
                  <h3>Process Scheduling</h3>
                  <div className="meta">Searchable PDF · 4 pages · 3 diagrams cleaned</div>
                  <ul>
                    {["FCFS is simple, but short jobs wait behind long ones.", "Round Robin gives each process a fixed time quantum.", "SJF minimises average waiting time, but can starve long jobs."].map((t) => (
                      <li key={t}><Tick />{t}</li>
                    ))}
                  </ul>
                  <div className="formula"><span>Turnaround time</span><code>TAT = CT − AT</code></div>
                  <div className="verified"><svg width="13" height="13" viewBox="0 0 16 16"><path d="M8 0l2.2 1.6 2.7-.1.8 2.6 2.2 1.5-.9 2.5.9 2.5-2.2 1.5-.8 2.6-2.7-.1L8 16l-2.2-1.6-2.7.1-.8-2.6L.1 10.4 1 7.9.1 5.4l2.2-1.5.8-2.6 2.7.1z" fill="#059669" /><path d="M5 8.2l2 2 4-4.2" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>Verified</div>
                </div>
                <div className="beam" aria-hidden="true" />
              </div>
              <div className="float f1"><i style={{ background: "var(--blue-soft)", color: "var(--blue)" }}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg></i>Searchable PDF</div>
              <div className="float f2"><i style={{ background: "var(--violet-soft)", color: "var(--violet)" }}><svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0l1.8 5.2L15 7l-5.2 1.8L8 14l-1.8-5.2L1 7l5.2-1.8z" /></svg></i>Quiz ready</div>
              <div className="float f3"><i style={{ background: "var(--green-soft)", color: "var(--green)" }}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3.2 3.2L13 4.5" /></svg></i>Admin verified</div>
            </div>
          </section>
        </div>

        <div className="strip">
          <div className="strip-cap">Structured for engineering curricula</div>
          <div className="track" aria-hidden="true">
            {[0, 1, 2, 3].flatMap((r) => BRANCHES.map(([a, b]) => <span key={r + a}>{a}<em>{b}</em></span>))}
          </div>
        </div>

        <div className="wrap">
          <section className="s" id="features">
            <div className="head reveal">
              <div className="eyebrow">Everything in one place</div>
              <h2>Find it. Understand it. Ace it.</h2>
              <p>One workspace for the whole semester, from the right PDF to the last mock exam.</p>
            </div>

            <div className="bento">
              <article className="card c-lib reveal">
                <span className="chip b">Semester Library</span>
                <h3>Notes sorted the way your syllabus is.</h3>
                <p>Browse by branch, semester and subject. Rate, bookmark and download. Every upload is reviewed before it goes live.</p>
                <div className="browse">
                  <div className="sems" role="group" aria-label="Semester">
                    {Object.keys(DATA).map((s) => (
                      <button key={s} className="sem" aria-pressed={sem === s} onClick={() => setSem(s)}>Sem {s}</button>
                    ))}
                  </div>
                  <div className="notes">
                    {DATA[sem].map((n, i) => (
                      <div className="note" key={sem + n[0]} style={{ "--k": i } as React.CSSProperties}>
                        <span className="chip b" style={{ fontSize: 9, padding: "3px 7px" }}>PDF</span>
                        <b>{n[0]}</b><small>{n[1]}</small>
                        <div className="stars" style={{ marginTop: 8 }}>{n[2]}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              <article className="card c-ai reveal" style={{ "--i": 1 } as React.CSSProperties}>
                <span className="chip v">PDF AI Studio</span>
                <h3>Any PDF becomes practice.</h3>
                <p>Summaries, adaptive quizzes and timed mock exams.</p>
                <div className="quiz">
                  <div className="q">Which algorithm can starve long jobs?</div>
                  {QUIZ.map((o, i) => (
                    <button key={o} className={"opt" + (picked !== null && i === QUIZ_OK ? " ok" : "") + (picked === i && i !== QUIZ_OK ? " no" : "")} onClick={() => setPicked(i)}>{o}</button>
                  ))}
                </div>
              </article>

              <article className="card c-circle reveal" id="circles">
                <span className="chip g">Study Circles</span>
                <h3>Don’t study alone.</h3>
                <p>Live rooms for your branch, with shared notes inside the chat.</p>
                <div className="chat">
                  <div className="msg"><b>Aarav</b>Anyone got the DBMS Unit 4 PDF?</div>
                  <div className="msg me">Uploaded, verified ✓</div>
                  <div className="msg typing"><i /><i /><i /></div>
                </div>
              </article>

              <article className="card c-plan reveal" style={{ "--i": 1 } as React.CSSProperties}>
                <span className="chip b">AI Study Planner</span>
                <h3>A plan that fits your exams.</h3>
                <p>Weekly blocks built around your subjects.</p>
                <div className="week">
                  {["MON", "TUE", "WED", "THU", "FRI"].map((d) => <div className="day" key={d}>{d}</div>)}
                  {[["b s", "OS"], ["v t", "DBMS"], ["g s", "CN"], ["b t", "OS"], ["v s", "DBMS"], ["g t", "CN"], ["b s", "Quiz"], ["v t", "Rev"], ["g s", "Mock"], ["b t", "Rev"]].map(([c, l], i) => (
                    <div className={"blk " + c} key={i}>{l}</div>
                  ))}
                </div>
              </article>

              <article className="card c-rev reveal" style={{ "--i": 2 } as React.CSSProperties}>
                <span className="chip a">Trusted by review</span>
                <h3>Quality, checked.</h3>
                <p>Student uploads wait for an admin. Reports and ratings flag weak notes.</p>
                <div className="rev">
                  <div className="rrow"><div>Compiler Design, Unit 2<span>Pending review</span></div><span className="chip a" style={{ margin: 0 }}>Pending</span></div>
                  <div className="rrow"><div>Computer Networks, Unit 1<span>Approved by admin</span></div><span className="chip g" style={{ margin: 0 }}>Verified</span></div>
                </div>
              </article>
            </div>
          </section>

          <section className="s" id="how" style={{ paddingTop: 20 }}>
            <div className="head reveal">
              <div className="eyebrow">How it works</div>
              <h2>From open tab to open book.</h2>
            </div>
            <div className="steps">
              {[["01", "Pick your semester", "Choose your branch and semester. Your subjects and verified notes are already there."], ["02", "Open it in the Studio", "Drop in any PDF and get a summary, a quiz, or a full timed mock exam in seconds."], ["03", "Revise with your circle", "Plan the week, focus with a timer, and trade notes with people on the same syllabus."]].map(([n, h, p], i) => (
                <div className="step reveal" key={n} style={{ "--i": i } as React.CSSProperties}><div className="n">{n}</div><h3>{h}</h3><p>{p}</p></div>
              ))}
            </div>
            <div className="nums">
              {["engineering branches, structured by semester", "AI study modes: summary, quiz, mock exam", "place for notes, plans, focus and circles"].map((t, i) => (
                <div className="num reveal" key={t} style={{ "--i": i } as React.CSSProperties}><b>{nums[i]}</b><span>{t}</span></div>
              ))}
            </div>
          </section>

          <section className="reveal" style={{ paddingBottom: 0 }}>
            <div className="final">
              <h2>Ready to boost your grades?</h2>
              <p>Sign in on your laptop or phone and keep your library, bookmarks and study progress in sync.</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
                <Link className="btn white big" href={user ? "/dashboard" : "/signup"}>{user ? "Open dashboard" : "Create free account"} <span className="arr">→</span></Link>
                <Link className="btn ghost big" href={gate("/dashboard/library")}>Browse the library</Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot">
            <div><Link href="/" className="logo"><i />Noteshub</Link><p>Verified semester notes and AI study tools for engineering students.</p></div>
            <nav>
              <Link href={gate("/dashboard/library")}>Library</Link>
              <Link href={gate("/dashboard/ai-tools")}>AI Studio</Link>
              <Link href={gate("/dashboard/circles")}>Study Circles</Link>
              <Link href={gate("/dashboard/planner")}>Planner</Link>
              <Link href={gate("/dashboard/focus")}>Focus Space</Link>
            </nav>
          </div>
          <div className="copy">© 2026 Noteshub. Made for students.</div>
        </div>
      </footer>
    </div>
  );
}
