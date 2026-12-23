# Mohammad Kamran Ikram: personal website

Live at https://kamran-ikram.github.io

| File | What it is |
| --- | --- |
| `index.html` | Home: about, interests, selected papers, news |
| `research.html` | Research topics with five working figures |
| `publications.html` | Papers, numbered the same way as the CV |
| `experience.html` | Work, education and training |
| `teaching.html` | Courses, PhD guide, talks, awards and service |
| `style.css` | Colours, type and layout for every page |
| `street.js` | Figure 1 on the Research page |
| `figures.js` | Figures 2 to 5 on the Research page |
| `pubs.js`, `publications.bib` | The BibTeX links |
| `fonts/` | STIX Two, the typeface (free licence included) |

## Common changes

- **Add news:** in `index.html`, find `Add new items at the top`. Copy one `<dt>` and `<dd>` pair and edit it. Keep about six.
- **Add a paper:** in `publications.html`, copy one `<li>` block in the right section and renumber. Add its citation to `publications.bib` and use the same name in `data-cite`.
- **Replace the CV:** upload a new `Mohammad-Kamran-Ikram-CV.pdf` with exactly the same name.
- **After changing `style.css` or a `.js` file:** raise the number after `?v=` in every page, so browsers fetch the new one.
