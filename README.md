# Portfolio

My personal website: experience, projects, skills, contact links and resume on one page.

[Live site](https://portfolio-rho-self-82.vercel.app)

https://github.com/user-attachments/assets/246fa9fe-cde4-4a79-9bd1-96a431618d61

![Home page of the portfolio](docs/home.jpg)

## What it does

Shows my internship experience and selected projects, with links to their code.
Lists my skills and how to contact me, and links to my resume as a PDF.
Has two themes, and remembers which one you picked. Light is an ink drawing on paper; dark is the photo it was drawn from. Moving the cursor over the first screen tears one open to show the other.

Each project comes with something to try:

- **Encrypted Drive:** search made-up files on your device or on the server, and see what the server learns from it.
- **AGNIYA:** real Paillier encryption in your browser, with a toy 256-bit key. Four encrypted numbers are added without decrypting them.
- **Avanguard:** type a message and see what is sealed or blocked before the AI reads it. Uses the project's own patterns.
- **MediKiosk:** write a prescription line and see it become a pill for each day and time. Uses the project's own reading rules.
- **Pune Pocket:** pick stops, move curfew, and see the latest time you can leave. Uses the project's own planner.
- **Campus Lost & Found:** say what you remember about a lost bottle. The project's own score decides whether it matches.
- **Cadence:** log gym sets on a figure made of blocks and see which muscles you missed.
- **Emotion Analyzer:** take words out of a sentence and see the answer change. These are saved results from the trained models.
- **Cedar:** a slider adds rules and doubles the number of combinations each time. Point at a block to read one combination, and see which rules decide the most outcomes.
- **PromptLens:** type a prompt and see which words are vague or wasted, and its score. Uses the project's own rules.
- **WidViz:** a slider condenses 1,024 frames into 16. This one only illustrates the idea.

## How it works

```mermaid
flowchart LR
    G[GitHub main branch] -->|push| V[Vercel builds the site]
    V -->|static files| B[Browser]
    B --> A[App.js]
    S -->|when Projects is near| T[3D stage, three.js]
    A --> S[Header, Hero, Experience, Projects, Skills, Contact]
    A <-->|theme choice| L[localStorage]
```

1. A push to `main` makes Vercel run `npm run build`.
2. The build turns the React code into plain HTML, CSS and JavaScript files. There is no backend.
3. `src/App.js` puts the page together from one component per section.
4. The text for each section lives in its component, for example `src/components/Projects.js`.
5. The theme button switches the colours and saves the choice in the browser.
6. `src/lib/brush.js` builds the torn shape and uses it as a clip-path on the hidden theme's copy of the first screen.
7. `src/lib/stage.js` draws 1,024 boxes that rearrange for each project. It loads only when you scroll near the projects, and the text and demos work without it.

## Tech stack

| Tool | Why |
|---|---|
| React 18 | Splits the page into one small component per section |
| Create React App | Provides the dev server and build with no setup |
| three.js | Draws the 3D project shapes |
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

Font: Archivo, bundled through Fontsource.
