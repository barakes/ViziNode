# ViziNode

רואים מבני נתונים זזים, צעד אחרי צעד: שרשראות, עצים, מחסניות ותורים, עם הקוד ליד הציור.
בנוי לפי מחלקות יחידה 4 שלומדים במה"ט ובבגרות (`Node<T>`, `BinNode<T>`, `Stack<T>`, `Queue<T>`).

> Work in progress.

## Running it

**Server** (Java 25): open `backend` in IntelliJ and run `VizinodeApplication`, or `cd backend` and `./gradlew bootRun`.
It listens on http://localhost:8080.

**Page** (Node.js): `cd frontend`, `npm install` once, then `npm run dev`, and open http://localhost:5173.
Requests to `/api` go to the server on port 8080.
