# Study Deck

Course study decks for Laurier and Waterloo students under one account:

- **BU111** (Laurier) at `/bu111`: study notes with the course diagrams built in, flashcards, a multiple-choice bank, short-answer practice and a progress dashboard that adapts to what each person keeps missing.
- **MATH 135** (Waterloo) at `/math135`: lessons that teach every midterm topic from zero, 250+ practice questions with full solutions and marking checklists, two timed mock midterms, flashcards, and a "Mark with AI" prompt people paste into their own AI chat.
- **CS 135** (Waterloo) at `/cs135`: a Home page with the countdown, the next thing to do and readiness (the exam date and term are set in one `EXAM` line at the top of `engine.js`); lessons for L01 to L12 from zero; a stepping trainer that checks each substitution step against the CS135 rules; "write the function" problems run against hidden tests in a small Beginning Student interpreter built into the page (limited to the midterm's allowed constructs) with a check of the contract, purpose and tests; value-or-ERROR drills; "write the tests" problems graded on correctness, cond coverage and catching buggy versions; an Exam conditions switch (one attempt, no Run button, stepping in paper format); a pattern drill; 17-question multiple-choice sprints; per-lecture checklists; a Scratchpad; three 77-mark mock exams that can be printed and written on paper with the clock running, then typed in to be marked, plus a "Build a new paper" button that assembles a fresh 77-mark paper from the question bank (questions you haven't got right first); flashcards; printable notes (including one-page summaries of the course style guide and of how the HtDP textbook differs from CS 135); a "Report it" button on questions, and on-page AI marking of written answers and marking guides once `ANTHROPIC_API_KEY` is set in Vercel (it shares `api/mark.js` and the daily limit with BU111; without a key the page offers a copy-a-prompt panel instead). Reports show up for site owners on the courses page (`GET /api/suggest?reports=1`).
- **EC120** (Laurier) at `/ec120`: final exam deck for Intro Microeconomics. Lessons for all 20 chapters and the textbook appendix, built from the lecture slides and textbook, 800+ exam-style multiple-choice questions written in the style of the past two midterms and the MyLS practice quizzes, 21 number drills that generate new problems, 80-question timed mock finals scored by chapter, a weak-chapter check, flashcards, and a cheat sheet that comes ready-made for both sides of the allowed 8.5 × 11 sheet (formula box, every chapter, worked examples, graph packs, MC traps) and can be rebuilt from your weak chapters or edited block by block, with a per-side fill meter. Source in `src/ec120/` (`python3 src/ec120/build.py` writes `ec120.html`).
- **MATH 137** (Waterloo) at `/math137`: lessons from zero through continuity (notes 2.8), 450+ exam-style questions from the course notes, quizzes, every section's lecture notes and four past midterms, two timed mocks, an N and δ checker, proof drills and flashcards.

`/` is the course picker, and `/login` is the shared login and sign-up page. Anyone with an `@mylaurier.ca`, `@wlu.ca` or `@uwaterloo.ca` email can sign up, and each course keeps its own progress under the same account.

## Deploy on Vercel (about 5 minutes)

### Option A: no terminal (GitHub + Vercel website)

1. Go to **github.com/new** and create a **private** repository (for example `bu111-deck`).
2. On the new repo's page, click **uploading an existing file** and drag in everything inside this folder (`api`, `index.html`, `login.html`, `package.json`, `package-lock.json`, `vercel.json`, `README.md`, `.gitignore`). Click **Commit changes**.
3. Go to **vercel.com/new**, pick that repository and click **Import**. Leave the framework preset on **Other** and click **Deploy**.
4. In the new Vercel project, open the **Storage** tab, choose **Create Database**, pick **Neon** (serverless Postgres, free tier), and connect it to this project for all environments. This adds the `DATABASE_URL` setting automatically.
5. Open **Deployments**, click the **⋯** menu on the latest deployment and choose **Redeploy**, so the site picks up the database.
6. Visit `https://<your-project>.vercel.app`, click **Sign up**, and you're in. The database tables are created on the first request.

### Option B: terminal

```bash
cd bu111-deck
npx vercel          # log in when the browser opens, accept the defaults
# then add Neon from the project's Storage tab in the Vercel dashboard (step 4 above)
npx vercel --prod
```

## Settings (optional)

Set these under **Settings → Environment Variables**, then redeploy.

| Name | What it does | Default |
|---|---|---|
| `ALLOWED_EMAIL_DOMAINS` | Comma-separated email domains allowed to sign up. Use `*` to let anyone sign up. If you set this, include `uwaterloo.ca` so Waterloo students can join. | `mylaurier.ca,wlu.ca,uwaterloo.ca` |
| `AUTH_SECRET` | Key used to sign login sessions. If unset, one is derived from the database URL. Changing it logs everyone out. | derived |
| `SMTP_USER` / `SMTP_PASS` | The email account that sends password reset links. For Gmail, use the address and a 16-character app password (Google Account → Security → 2-Step Verification → App passwords). | not set |
| `SMTP_HOST` / `SMTP_PORT` | Only needed for a non-Gmail SMTP server. | `smtp.gmail.com` / `465` |
| `MAIL_FROM` | Sender shown on reset emails. | `Study Deck <SMTP_USER>` |
| `RESEND_API_KEY` | Use Resend instead of SMTP (needs a domain verified in Resend). | not set |
| `ANTHROPIC_API_KEY` | Turns on AI marking for short answers ("Mark my answer"). Without it, people get the built-in keyword check. | not set |
| `MARK_MODEL` | Claude model used for AI marking. | `claude-haiku-4-5-20251001` |
| `ADMIN_EMAILS` | Site owners: can see user counts and the Course requests panel (comma-separated). | `kuru3516@mylaurier.ca` |
| `MARK_DAILY_LIMIT` | AI markings each person can use per day (keeps API costs predictable). | `25` |

## How it works

- **Pages:** `index.html` is the course picker, `bu111.html` and `math135.html` are the course decks (served at `/bu111` and `/math135`), and `login.html` is the login and sign-up page. Visitors without a session are sent to `/login?next=<page>` and come back to that page after logging in. They can also continue as a guest (progress then stays in that browser only).
- **CS 135 source:** `cs135.html` is built from `src/cs135/` (`bsl.js` is the interpreter and stepper, `units_*.js` the lessons, `bank_*.js` the questions, `mocks.js`, `cards.js`, `notes.js`, `engine.js`). Edit those, then run `python3 src/cs135/build.py` and copy `src/cs135/dist/cs135.html` to the repo root.
- **MATH 135 source:** `math135.html` is built from the files in `src/math135/` (lessons, questions, solutions and the deck engine). Edit those, then run `python3 src/math135/build.py` and commit the new `math135.html`. `src/` is not deployed (see `.vercelignore`).
- **API** (`/api`, Vercel serverless functions): `suggest` (course suggestions and votes), `signup`, `login`, `logout`, `forgot` (emails a reset link), `reset` (sets a new password from the link), `account` (change password), `me` (current user and saved progress; `?course=math135` for another course, `?summary=1` for the course picker), `progress` (save; `?course=` as above), `stats` (pooled answer counts), `mark` (AI marking). `GET /api/me?config=1` returns the allowed sign-up domains.
- **Function limit:** Vercel's Hobby plan allows 12 serverless functions per deployment, and the site uses exactly 12 (every file in `api/` except `_lib.js`). New courses don't need new functions; for anything else, add it to an existing route.
- **Storage:** Neon Postgres: `bu_users` (name, email, bcrypt password hash), `bu_progress` (one JSON document of BU111 progress per user, unchanged so existing accounts carry over), `sd_progress` (one JSON document per user per other course), `bu_qstats` (anonymous right/wrong totals per multiple-choice question), `bu_tokens` (hashed one-time reset links), `bu_limits` (rate-limit log) and `bu_usage` (daily AI marking counts).
- **Forgotten passwords:** "Forgot password?" emails a one-time link that expires in an hour (sent through `SMTP_USER`/`SMTP_PASS` or Resend). The request always answers the same way, so it can't be used to find out who has an account. Signed-in people can change their password under Progress → Account settings.
- **Rate limits:** stored in the database, so they apply across all server instances: 10 login attempts per email and 40 per IP per 15 minutes, 3 reset emails per address per 15 minutes, 10 sign-ups per IP per hour.
- **Short-answer feedback:** with `ANTHROPIC_API_KEY` set, answers are marked by Claude against the model points (capped per person per day). Without it, or if the AI call fails, the keyword check scores each part by how many model points and slide terms the answer covers.
- **Sessions:** a signed, httpOnly, SameSite=Lax cookie that lasts 30 days.
- **Sync:** progress is merged with the account when you log in (so guest progress carries over), saved a few seconds after changes and again when the tab is closed. Logging out clears the progress cached in that browser.

### Adding a course

1. Add the course id to `COURSES` in `api/_lib.js`.
2. Add its page (for example `newcourse.html`, served at `/newcourse`). It saves with `PUT /api/progress?course=newcourse` and loads with `GET /api/me?course=newcourse`. Include a `sum: {ready: 0-100}` field in the saved document to show readiness on the course picker.
3. Add it to `courses.js`. That adds its card to the course picker and its exam to the login page countdown.
4. Add it to `LIVE` in `api/suggest.js`, so people can't request a course that's already here.

### Course suggestions

The course picker ends with a "Suggest a course" card. Signed-in people suggest a course (code, school, optional note) or tap **Me too** on one of the most requested courses, so each person counts once per course. Site owners (`ADMIN_EMAILS`) also see a "Course requests" panel with every request and note. Stored in `sd_suggest` and `sd_suggest_votes`.

### How BU111 adapts to each person

- **Spaced review:** every flashcard has a recall level from 0 to 5. "Got it" moves it up and pushes the next review further out (10 min, 1 h, 6 h, 1 day, 3 days); "Again" drops it to 0. **Smart review** shows due cards first, then new cards from your weakest topics.
- **Smart practice:** multiple-choice questions are picked with weights that favour ones you've never tried, ones you got wrong, topics where your mastery is low, and questions classmates commonly miss.
- **Mastery and readiness:** per topic, flashcard recall (40%), multiple-choice accuracy (45%, fully counted after 6 answers) and whether you've read the notes (15%).
- **Study next:** the Progress tab ranks what to do next from all of the above, including reading time per topic.

## Good to know

- The keyword check can't judge how well a point is explained, so it tells people to compare with the model answer.

## BU111: midterm and final decks

BU111 has two decks behind one course card: `/bu111-midterm` (midterm prep) and `/bu111` (final prep).
Both are built by `python3 src/bu111/build.py` and share one saved progress per account.

**Each new term:** update the two exam dates and times in the `decks` list for `bu111` in `courses.js`.
The course card highlights whichever exam is next, and both decks read their countdowns and date lines
from that file, so nothing else needs editing for the dates.
