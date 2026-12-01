# ViziNode

רואים מבני נתונים זזים, צעד אחרי צעד: שרשראות, עצים, מחסניות ותורים, עם הקוד ליד הציור.
בנוי לפי מחלקות יחידה 4 שלומדים במה"ט ובבגרות (`Node<T>`, `BinNode<T>`, `Stack<T>`, `Queue<T>`).

> Work in progress.

## Running it

**Server** (Java 25): open `backend` in IntelliJ and run `VizinodeApplication`, or `cd backend` and `./gradlew bootRun`.
It listens on http://localhost:8080 and needs these environment variables (never in a file):

| Variable | What |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL (Neon) |
| `ADMIN_TOKEN` | Opens `GET /api/stats`. Without it, the statistics aren't served at all. |
| `FRONTEND_ORIGIN` | On Render: the page's address, the only site allowed to call the API from a browser (CORS). |

**Page** (Node.js): `cd frontend`, `npm install` once, then `npm run dev`, and open http://localhost:5173.
Requests to `/api` go to the server on port 8080.

**Tests:** the engine in `frontend` with `npm test` (Vitest); the server in `backend` with `./gradlew test`
(Docker must be running: the server's tests use a real, temporary PostgreSQL).

## The server's part

The drawing works without the server (it all runs in the browser), so a sleeping free server never
blocks a student. The server adds what the browser can't do alone:

- **Anonymous statistics.** The page checks an answer itself, instantly, and reports it. No account, no
  address, no device id: only the question, right or wrong, and the answer given (digits, commas and
  minus only). `GET /api/stats` shows each question's success rate and its **most common wrong answer**,
  which is exactly what a lecturer wants to know. Behind a token compared in constant time.
- **Share links.** `?s=a7Kx9Q` opens a chain and an operation, so a teacher can send the whole class one
  example. Random 8-letter codes, so nobody can walk through other people's examples.
- **Limits per address** (sliding window, the client address from Cloudflare's header), and **CORS** that
  lets only the page's own address call the API.

| Method | Path | |
|---|---|---|
| `GET` | `/api/health` | `{"status":"ok"}` |
| `POST` | `/api/attempts` | `{"questionId","correct","answer"}` → `204`; `400`; `429` |
| `GET` | `/api/stats` | header `X-Admin-Token` → per question: attempts, right %, most common wrong answer; `404` otherwise |
| `POST` | `/api/shares` | `{"operationId","chain":[...],"x","k","chain2":[...],"structure","tree":[...],"text"}` → `201 {"code"}`; `400`; `429` |
| `GET` | `/api/shares/{code}` | the example; `404` |

## How it works

Every operation (insert, delete, reverse...) runs for real on a small model of the chain and takes a
**snapshot after every line of code**: the nodes, where each arrow points, where each variable stands,
and which line ran. The page only plays these snapshots back, so stepping backwards is free, and the
engine is tested without a screen. The nodes keep their places while the arrows change, so a reversal
shows exactly what students find hard: the arrows turning one by one.

Binary trees (`BinNode<T>`) work the same way, with one thing added: **the call stack**. Every recursive
call goes on the stack with its node and its local variables, and leaves it with what it returns, so a
student sees which call is running, which calls are waiting for it, and where a call on an empty child
(`null`) lands. The tree is drawn by levels: each node's column is its place in an in-order walk.

Stacks and queues (`Stack<T>`, `Queue<T>`) keep every item's identity while it moves: `temp.push(s.pop())`
takes the same item out of one stack and puts it into another, so on screen it glides across. That makes
the exams' favourite rule visible: whatever you take out to look at, you put back.
