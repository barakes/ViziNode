# ViziNode

רואים מבני נתונים זזים, צעד אחרי צעד: שרשראות, עצים, מחסניות ותורים, עם הקוד ליד הציור.
בנוי לפי מחלקות יחידה 4 שלומדים במה"ט ובבגרות (`Node<T>`, `BinNode<T>`, `Stack<T>`, `Queue<T>`).

> Work in progress.

## Running it

**Server** (Java 25): open `backend` in IntelliJ and run `VizinodeApplication`, or `cd backend` and `./gradlew bootRun`.
It listens on http://localhost:8080.

**Page** (Node.js): `cd frontend`, `npm install` once, then `npm run dev`, and open http://localhost:5173.
Requests to `/api` go to the server on port 8080.

**Tests:** the engine in `frontend` with `npm test` (Vitest); the server in `backend` with `./gradlew test`.

## How it works

Every operation (insert, delete, reverse...) runs for real on a small model of the chain and takes a
**snapshot after every line of code**: the nodes, where each arrow points, where each variable stands,
and which line ran. The page only plays these snapshots back, so stepping backwards is free, and the
engine is tested without a screen. The nodes keep their places while the arrows change, so a reversal
shows exactly what students find hard: the arrows turning one by one.
