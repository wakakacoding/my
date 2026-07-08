---
title: "Hello, World"
date: "2026-07-01"
description: "Launching this site and writing about why I built it the way I did."
---

Hi there. Welcome to my little corner of the internet.

I built this site for a simple reason: **I wanted a place to write.** Not on social media. Not on a platform someone else owns. Just a quiet space where I can think out loud and share what I learn.

## Why no JavaScript?

You might notice this site has zero JavaScript. No frameworks. No build pipeline with a thousand dependencies. Just HTML and CSS.

I made this choice deliberately. The web has become incredibly complex, and for what? Most personal blogs don't need React or Vue or a CSS-in-JS solution. They need good typography and a clean layout.

By shipping only HTML and CSS, this site:

- **Loads instantly.** The entire page is smaller than a typical JavaScript bundle.
- **Works everywhere.** Browsers, screen readers, text-based browsers, whatever you throw at it.
- **Won't break.** No dependencies means nothing to go stale or have a security vulnerability.

## The build script

I do use a small build script to convert Markdown into HTML pages. It's about 300 lines of JavaScript with **zero npm dependencies**. Just Node.js built-ins. I wrote my own Markdown parser instead of pulling in a library.

Why? Because it's fun. And because I wanted to prove to myself that I could.

## What I'll write about

I plan to write about:

- Software engineering and architecture
- Things I'm learning
- Books I'm reading
- Projects I'm building

No schedule. No pressure. Just writing when I have something to say.

## The design

The design is deliberately minimal. A warm off-white background, a confident blue accent, and lots of whitespace. The typography uses your system font &mdash; no web font downloads, no flash of unstyled text. It should look good on any screen.

I took inspiration from sites like [Linear](https://linear.app), [Apple's design philosophy](https://www.apple.com), and countless personal blogs that prioritize reading over flash.

---

If you've made it this far, thanks for reading. I hope you'll come back.
