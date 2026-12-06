/* The courses on Study Deck. Add a course here (plus its id in COURSES in api/_lib.js and its page)
   and it appears on the course picker and in the login page's exam countdown. */
window.SD_COURSES = [
  { id: "ec120", href: "/ec120", school: "Wilfrid Laurier University", short: "Laurier", code: "EC120", name: "Introduction to Microeconomics",
    exam: Date.UTC(2026, 11, 17, 13, 30, 0), examText: "Final Thu Dec 17 · 8:30 to 10:30 am",
    inside: ["All 20 chapters from zero", "800+ exam-style questions", "21 number drills with new numbers every time", "80-question mock finals and a ready-made two-sided cheat sheet you can edit"] },
  { id: "cs135", href: "/cs135", school: "University of Waterloo", short: "Waterloo", code: "CS 135", name: "Designing Functional Programs",
    exam: Date.UTC(2026, 10, 10, 0, 0, 0), examText: "Midterm Mon Nov 9 · 7:00 to 8:50 pm",
    inside: ["L01 to L12 from zero", "395 questions", "Code and tests checked by a built-in Racket", "3 mock exams, plus new ones built on demand"] },
  { id: "math137", href: "/math137", school: "University of Waterloo", short: "Waterloo", code: "MATH 137", name: "Calculus 1 for Honours Mathematics",
    exam: Date.UTC(2026, 9, 26, 23, 0, 0), examText: "Midterm Mon Oct 26 · 7:00 to 8:50 pm",
    inside: ["14 topics from zero", "510 exam-style questions", "2 mock midterms", "N and δ checker + proof drills"] },
  { id: "math135", href: "/math135", school: "University of Waterloo", short: "Waterloo", code: "MATH 135", name: "Algebra for Honours Mathematics",
    exam: Date.UTC(2026, 9, 21, 23, 0, 0), examText: "Midterm Wed Oct 21 · 7:00 to 8:50 pm",
    inside: ["11 topics from zero", "250+ practice questions", "2 mock midterms", "AI marking prompts"] },
  { id: "bu111", href: "/bu111", school: "Wilfrid Laurier University", short: "Laurier", code: "BU111", name: "Understanding the Business Environment",
    /* One course, two decks. Each term, update the two exam dates here; the course card, the login
       countdown and both decks' countdowns and date lines read them from this file. */
    decks: [
      { kind: "Midterm", label: "Midterm prep", href: "/bu111-midterm",
        exam: Date.UTC(2026, 9, 9, 20, 0, 0), examText: "Midterm Fri Oct 9 · 4:00 to 5:30 pm",
        inside: ["Diamond-E, KSFs and KPIs, PEST, Five Forces, Generic Strategies", "Analytical thinking, case method and citing", "87 multiple choice, 174 flashcards", "Mock midterms and short answers"] },
      { kind: "Final", label: "Final prep", href: "/bu111",
        exam: Date.UTC(2026, 11, 12, 17, 0, 0), examText: "Final Sat Dec 12 · 12:00 to 2:30 pm",
        inside: ["Every post-midterm topic, plus the models it applies", "TVM lab: new problems checked to the cent", "258 multiple choice, 298 flashcards", "Mock finals, 68 short answers and a timed written-section mock"] }
    ] }
];

/* Courses with several decks (a midterm and a final): the "active" deck is the next upcoming exam,
   or the most recent one once both have passed. Pages read c.exam, c.examText, c.inside and c.href
   from it, and window.SD_DECK(id, kind) gives a deck's own date for its countdown. */
(function(){
  const now=Date.now();
  window.SD_COURSES.forEach(c=>{
    if(!c.decks) return;
    const up=c.decks.filter(d=>d.exam>now).sort((a,b)=>a.exam-b.exam);
    const act=up[0]||[...c.decks].sort((a,b)=>b.exam-a.exam)[0];
    c.active=act; c.exam=act.exam; c.examText=act.examText; c.inside=act.inside; c.href=act.href;
  });
  window.SD_DECK=(id,kind)=>{const c=window.SD_COURSES.find(x=>x.id===id);return c&&c.decks?c.decks.find(d=>d.kind===kind)||null:null};
})();
