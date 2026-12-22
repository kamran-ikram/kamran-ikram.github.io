# Mohammad Kamran Ikram: personal website

Live at https://kamran-ikram.github.io

| File | What it is |
| --- | --- |
| `index.html` | Home, with the interactive street |
| `research.html` | Research topics, each with something to try |
| `publications.html` | Papers, with search and filters |
| `experience.html` | Work, education and training |
| `teaching.html` | Courses, PhD guide, talks, awards and service |
| `style.css` | Colours, type and layout for every page |
| `street.js` | The street model on the home page |
| `figures.js` | The four figures on the Research page |
| `pubs.js`, `publications.bib` | Search, filters and citations |
| `site.js` | Small things shared by every page |

## Common changes

- **Add news:** in `index.html`, find `Add new items at the top`. Copy one `<li>` line and edit it. Keep four, and move the oldest into "Older news".
- **Add a paper:** in `publications.html`, copy one `<li data-kind=...>` block under the right year. Add its citation to `publications.bib` and use the same name in `data-cite`.
- **Replace the CV:** upload a new `Mohammad-Kamran-Ikram-CV.pdf` with exactly the same name.
- **After changing `style.css` or a `.js` file:** raise the number after `?v=` in every page, so browsers fetch the new one.
