# Portfolio

My personal website: experience, projects, skills, contact links and resume on one page.

[Live site](https://portfolio-rho-self-82.vercel.app)

![Home page of the portfolio](docs/home.jpg)

## What it does

Shows my internship experience and selected projects, with links to their code.
Lists my skills and how to contact me, and links to my resume as a PDF.
Has a dark and a light theme, and remembers which one you picked.

## How it works

```mermaid
flowchart LR
    G[GitHub main branch] -->|push| V[Vercel builds the site]
    V -->|static files| B[Browser]
    B --> A[App.js]
    A --> S[Header, Hero, Experience, Projects, Skills, Contact]
    A <-->|theme choice| L[localStorage]
```

1. A push to `main` makes Vercel run `npm run build`.
2. The build turns the React code into plain HTML, CSS and JavaScript files. There is no backend.
3. `src/App.js` puts the page together from one component per section.
4. The text for each section lives in its component, for example `src/components/Projects.js`.
5. The theme button switches the colours and saves the choice in the browser.

## Tech stack

| Tool | Why |
|---|---|
| React 18 | Splits the page into one small component per section |
| Create React App | Provides the dev server and build with no setup |
| AOS | Fades sections in as you scroll |
| Plain CSS | One page does not need a CSS framework; variables handle the two themes |
| Vercel | Free hosting that redeploys on every push |

## Run it locally

You need Node.js (tested with version 24).

```
git clone https://github.com/devanshkadu2005/Portfolio.git
cd Portfolio
npm ci
npm start
```

Then open http://localhost:3000.

## My role

I built and maintain this site myself.

## Credits

Icons from Font Awesome. Fonts (Inter and Space Grotesk) from Google Fonts.
