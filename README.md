# Personal Website

A minimal personal website — hand-crafted HTML and CSS, with a simple build script for the blog. Zero JavaScript, zero frameworks, zero CDN requests.

## Philosophy

- **Fast.** No JavaScript bundles. No web fonts. Just HTML and CSS files that load instantly.
- **Simple.** The entire site fits in a few hundred lines of CSS and straightforward HTML.
- **Durable.** No dependencies to go stale. No framework to upgrade. This site will work in 10 years.

## Structure

```
├── index.html               Homepage (hand-crafted)
├── about/index.html         About page (hand-crafted)
├── projects/index.html      Projects page (hand-crafted)
├── blog/                    Blog (generated; commit to git)
│   ├── index.html           Blog listing
│   └── {slug}/index.html    Individual posts
├── assets/css/styles.css    All styles in one file
├── content/blog/            Markdown source for blog posts
├── templates/               HTML templates for blog pages
├── scripts/build.js         Build script (zero npm deps)
└── favicon.svg              Simple SVG favicon
```

## Writing Blog Posts

1. Create a Markdown file in `content/blog/` named `YYYY-MM-DD-slug.md`:

```markdown
---
title: "Your Post Title"
date: "2026-07-15"
description: "A short description for the listing page and meta tags."
---

Write your post body here. **Markdown** is supported, including:

## Headings

- Lists
- [Links](https://example.com)
- `inline code`
- Blockquotes

```python
print("fenced code blocks")
\```
```

2. Run the build script:

```bash
node scripts/build.js
```

3. Open the generated pages in your browser. The blog listing is at `blog/index.html`, and each post is at `blog/{slug}/index.html`.

4. Commit and deploy.

## Customizing

- Replace `Your Name` throughout the HTML files with your actual name.
- Update `about/index.html` with your bio, contact links, and interests.
- Update `projects/index.html` with your actual projects.
- Adjust the color palette in `assets/css/styles.css` — the CSS custom properties are all at the top of the file in `:root`.

## Deployment

The generated HTML files are committed to git, so you can deploy to any static host by pointing it at the repository root:

**GitHub Pages:** Push to GitHub, enable Pages from the main branch, root directory.

**Netlify / Vercel:** Connect the repo and set the publish directory to `.` (root). Optionally set the build command to `node scripts/build.js`.

## License

Feel free to use this as a template for your own site.
