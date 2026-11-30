# craig-97.github.io

Craig Baxter's interactive CV: https://craig-97.github.io/

A static page with no build step: `index.html`, `css/site.css` and `js/site.js`, served as-is by GitHub Pages.

## Updating from the CV

The content, icons, logos and PDF come from the CV's HTML source, which isn't in this repo.

```bash
npm install
npm run extract-assets -- <path/to/cv.html>   # brand icons (js/icons.js) and company logos (assets/logos)
npm run build-pdf -- <path/to/cv.html>        # public/Craig_Baxter_CV.pdf, without the phone number
```

`build-pdf` needs Chrome installed. It stops with an error rather than write a PDF that still has a phone number in it.

Brand icons are from [Simple Icons](https://simpleicons.org/) (CC0) and [Lucide](https://lucide.dev/) (ISC). Fonts are [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Geist](https://fonts.google.com/specimen/Geist) (SIL Open Font License), loaded from Google Fonts.
