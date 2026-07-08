#!/usr/bin/env node

/**
 * Build script for personal website blog.
 *
 * Reads Markdown files from content/blog/, converts them to HTML,
 * and generates:
 *   - blog/{slug}/index.html for each post
 *   - blog/index.html (the blog listing page)
 *
 * Zero npm dependencies — uses only Node.js built-in modules.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT, "content", "blog");
const BLOG_DIR = path.join(ROOT, "blog");
const TEMPLATES_DIR = path.join(ROOT, "templates");

// ============================================================
// 1. Utility helpers
// ============================================================

/** Escape HTML special characters */
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Count words in plain text (for reading time) */
function countWords(text) {
  return text
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .split(/\s+/)
    .filter(Boolean).length;
}

/** Format a date string */
function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Extract slug from filename: "2026-07-01-hello-world.md" -> "hello-world" */
function slugFromFilename(filename) {
  const name = path.basename(filename, ".md");
  // Strip leading date prefix (YYYY-MM-DD-)
  const withoutDate = name.replace(/^\d{4}-\d{2}-\d{2}-/, "");
  return withoutDate.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
}

// ============================================================
// 2. Frontmatter parser
// ============================================================

/**
 * Parse frontmatter from Markdown content.
 * Expects:
 *   ---
 *   title: "Post Title"
 *   date: "2026-07-01"
 *   description: "Optional description"
 *   ---
 *   Post body here...
 */
function parseFrontmatter(raw) {
  const lines = raw.split("\n");
  if (lines[0]?.trim() !== "---") {
    return { meta: {}, body: raw };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === "---") {
      endIdx = i;
      break;
    }
  }

  if (endIdx === -1) {
    return { meta: {}, body: raw };
  }

  const metaStr = lines.slice(1, endIdx).join("\n");
  const body = lines.slice(endIdx + 1).join("\n").trim();

  // Parse simple key: value pairs
  const meta = {};
  for (const line of metaStr.split("\n")) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    let value = line.slice(colonIdx + 1).trim();
    // Strip surrounding quotes
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }

  return { meta, body };
}

// ============================================================
// 3. Markdown to HTML converter
// ============================================================

/**
 * Convert Markdown body text to HTML.
 * Handles the most commonly-used Markdown features for blog posts.
 */
function markdownToHtml(md) {
  // Normalize line endings
  md = md.replace(/\r\n/g, "\n");

  // Split into blocks (separated by one or more blank lines)
  const blocks = splitBlocks(md);

  const htmlBlocks = [];
  for (let i = 0; i < blocks.length; i++) {
    htmlBlocks.push(processBlock(blocks[i], blocks, i));
  }

  return htmlBlocks.join("\n\n");
}

/** Split Markdown into logical blocks */
function splitBlocks(md) {
  const blocks = [];
  const lines = md.split("\n");
  let current = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Fenced code blocks: consume until closing fence
    if (line.trimStart().startsWith("```")) {
      if (current.length > 0) {
        blocks.push(current.join("\n"));
        current = [];
      }
      const fence = line.trimStart();
      const codeLines = [line];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        codeLines.push(lines[i]); // closing fence
      }
      blocks.push(codeLines.join("\n"));
      continue;
    }

    // Blank line separates blocks
    if (line.trim() === "") {
      if (current.length > 0) {
        blocks.push(current.join("\n"));
        current = [];
      }
    } else {
      current.push(line);
    }
  }

  if (current.length > 0) {
    blocks.push(current.join("\n"));
  }

  return blocks;
}

/** Process a single Markdown block into HTML */
function processBlock(block, allBlocks, index) {
  const trimmed = block.trim();

  // Empty
  if (!trimmed) return "";

  // Fenced code block
  if (trimmed.startsWith("```")) {
    return processCodeBlock(trimmed);
  }

  // Horizontal rule
  if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
    return "<hr>";
  }

  // ATX heading
  if (/^#{1,6}\s/.test(trimmed)) {
    const level = trimmed.match(/^(#{1,6})/)[1].length;
    const text = trimmed.replace(/^#{1,6}\s*/, "").replace(/\s*#+$/, "");
    return `<h${level}>${processInline(text)}</h${level}>`;
  }

  // Blockquote (can be multiline with > continuation)
  if (trimmed.startsWith(">")) {
    return processBlockquote(trimmed);
  }

  // Unordered list
  if (/^[\-\*]\s/.test(trimmed)) {
    return processList(trimmed, "ul");
  }

  // Ordered list
  if (/^\d+\.\s/.test(trimmed)) {
    return processList(trimmed, "ol");
  }

  // Paragraph (default)
  return `<p>${processInline(trimmed)}</p>`;
}

/** Process a fenced code block */
function processCodeBlock(block) {
  const lines = block.split("\n");
  const lang = lines[0].replace(/^```\s*/, "").trim();
  // Remove first and last lines (the fences)
  const code = lines.slice(1, -1).join("\n");

  let html = '<pre><code';
  if (lang) {
    html += ` class="language-${escapeHtml(lang)}"`;
  }
  html += `>${escapeHtml(code)}</code></pre>`;
  return html;
}

/** Process a blockquote (handles multiline > continuation) */
function processBlockquote(block) {
  const lines = block.split("\n");
  const quoteLines = [];
  for (const line of lines) {
    // Remove leading >
    quoteLines.push(line.replace(/^>\s?/, ""));
  }
  const content = processInline(quoteLines.join("\n"));
  return `<blockquote><p>${content}</p></blockquote>`;
}

/** Process an unordered or ordered list */
function processList(block, tag) {
  const lines = block.split("\n");
  const items = [];
  let current = "";

  for (const line of lines) {
    const trimmed = line.trimStart();
    // Check if this is a new list item
    if (/^[\-\*]\s/.test(trimmed) || /^\d+\.\s/.test(trimmed)) {
      if (current) {
        items.push(current.trimEnd());
      }
      current = trimmed.replace(/^[\-\*]\s*|^\d+\.\s*/, "");
    } else {
      // Continuation of previous item
      current += " " + trimmed.trim();
    }
  }
  if (current) {
    items.push(current.trimEnd());
  }

  const itemsHtml = items.map((item) => `<li>${processInline(item)}</li>`).join("\n");
  return `<${tag}>\n${itemsHtml}\n</${tag}>`;
}

/** Process inline Markdown elements within a line/paragraph */
function processInline(text) {
  // First, protect inline code spans so we don't process formatting inside them
  const codeSpans = [];
  text = text.replace(/(`+)([^`]+?)\1/g, (match, ticks, code) => {
    codeSpans.push(`<code>${escapeHtml(code)}</code>`);
    return `\x00CODE${codeSpans.length - 1}\x00`;
  });

  // Images (must be processed before links)
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_, alt, src, title) => {
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${titleAttr} loading="lazy">`;
    });

  // Links
  text = text.replace(/\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_, label, href, title) => {
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(href)}"${titleAttr}>${label}</a>`;
    });

  // Bold (** or __)
  text = text.replace(/(\*\*|__)(.+?)\1/g, "<strong>$2</strong>");

  // Italic (* or _)
  text = text.replace(/(\*|_)(.+?)\1/g, "<em>$2</em>");

  // Restore code spans
  text = text.replace(/\x00CODE(\d+)\x00/g, (_, idx) => codeSpans[parseInt(idx)]);

  // Escape remaining HTML in plain text
  // (we do this last to avoid escaping our own generated HTML)
  // Actually we can't do blanket escaping here because we've already
  // injected HTML. Instead, we rely on authors not putting raw HTML
  // in their Markdown files without meaning it.

  return text;
}

// ============================================================
// 4. Page generators
// ============================================================

/** Read a template file and return its content */
function readTemplate(name) {
  const filePath = path.join(TEMPLATES_DIR, name);
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, "utf-8");
  }
  return null;
}

/** Generate the blog listing page (blog/index.html) */
function generateBlogIndex(posts) {
  // Sort posts newest first
  const sorted = [...posts].sort((a, b) => {
    if (a.dateISO && b.dateISO) return b.dateISO.localeCompare(a.dateISO);
    return b.filename.localeCompare(a.filename);
  });

  let postsHtml = "";
  if (sorted.length === 0) {
    postsHtml = '<p class="empty-state">$ ls ~/blog/<br>No posts yet. Check back soon.</p>';
  } else {
    const items = sorted.map((post) => {
      return [
        `    <li class="post-item">`,
        `      <time class="post-date" datetime="${post.dateISO}">${post.dateFormatted}</time>`,
        `      <div>`,
        `        <a href="${post.slug}/" class="post-title-link">${escapeHtml(post.title)}</a>`,
        post.description
          ? `        <p class="post-excerpt">${escapeHtml(post.description)}</p>`
          : "",
        `      </div>`,
        `    </li>`,
      ]
        .filter(Boolean)
        .join("\n");
    });
    postsHtml = `<ol class="post-list">\n${items.join("\n\n")}\n  </ol>`;
  }

  const year = new Date().getFullYear();
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>~/blog — Your Name</title>
  <meta name="description" content="Writing on software, design, and learning.">
  <link rel="stylesheet" href="../assets/css/styles.css">
  <link rel="icon" type="image/svg+xml" href="../favicon.svg">
  <meta property="og:title" content="~/blog — Your Name">
  <meta property="og:description" content="Writing on software, design, and learning.">
  <meta property="og:image" content="../assets/images/og-default.jpg">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary">
</head>
<body>
  <header class="site-header">
    <nav class="site-nav container-wide">
      <a href="../" class="site-logo">your-name</a>
      <ul class="nav-links">
        <li><a href="./" aria-current="page">~/blog</a></li>
        <li><a href="../projects/">~/projects</a></li>
        <li><a href="../about/">~/about</a></li>
      </ul>
    </nav>
  </header>
  <main class="site-main">
    <section class="container-wide">
      <header class="page-header">
        <h1 class="page-title"><span class="text-subtle font-mono" style="font-size:1.5rem">$</span> ls ~/blog/</h1>
        <p class="page-subtitle">Thoughts on software, design, and learning.</p>
      </header>
${postsHtml}
    </section>
    <div class="container-wide">
      <a href="../" class="back-link">~/home</a>
    </div>
  </main>
  <footer class="site-footer">
    <div class="container-wide">
      <p>&copy; ${year} Your Name &mdash; built with plain html &amp; css</p>
    </div>
  </footer>
</body>
</html>`;

  return html;
}

/** Generate an individual blog post page */
function generatePostPage(post) {
  const template = readTemplate("blog-post.html");
  if (!template) {
    throw new Error("templates/blog-post.html not found");
  }

  const year = new Date().getFullYear();
  const readingTime = Math.max(1, Math.ceil(post.wordCount / 200));

  return template
    .replace(/{{title}}/g, escapeHtml(post.title))
    .replace(/{{description}}/g, escapeHtml(post.description || post.title))
    .replace(/{{ogTitle}}/g, escapeHtml(post.title))
    .replace(/{{ogDescription}}/g, escapeHtml(post.description || ""))
    .replace(/{{ogImage}}/g, "/assets/images/og-default.jpg")
    .replace(/{{ogType}}/g, "article")
    .replace(/{{dateISO}}/g, post.dateISO)
    .replace(/{{dateFormatted}}/g, post.dateFormatted)
    .replace(/{{readingTime}}/g, String(readingTime))
    .replace(/{{year}}/g, String(year))
    .replace(/{{content}}/g, post.html);
}

// ============================================================
// 5. Main build function
// ============================================================

function build() {
  console.log("Building blog...\n");

  // Ensure blog directory exists
  if (!fs.existsSync(BLOG_DIR)) {
    fs.mkdirSync(BLOG_DIR, { recursive: true });
  }

  // Read all Markdown files from content/blog/
  if (!fs.existsSync(CONTENT_DIR)) {
    fs.mkdirSync(CONTENT_DIR, { recursive: true });
    console.log("Created content/blog/ directory (no posts yet)");
  }

  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort();

  const posts = [];

  for (const file of files) {
    const filePath = path.join(CONTENT_DIR, file);
    const raw = fs.readFileSync(filePath, "utf-8");
    const { meta, body } = parseFrontmatter(raw);

    const slug = slugFromFilename(file);
    const title = meta.title || slug.replace(/-/g, " ");
    const dateISO = meta.date || "";
    const dateFormatted = formatDate(dateISO);
    const description = meta.description || "";
    const html = markdownToHtml(body);
    const wordCount = countWords(html);

    const post = {
      filename: file,
      slug,
      title,
      dateISO,
      dateFormatted,
      description,
      html,
      wordCount,
    };

    posts.push(post);

    // Generate the post page
    const postDir = path.join(BLOG_DIR, slug);
    if (!fs.existsSync(postDir)) {
      fs.mkdirSync(postDir, { recursive: true });
    }
    const pageHtml = generatePostPage(post);
    const outputPath = path.join(postDir, "index.html");
    fs.writeFileSync(outputPath, pageHtml, "utf-8");

    console.log(`  ✓ /blog/${slug}/  (${post.wordCount} words, ~${Math.max(1, Math.ceil(post.wordCount / 200))} min read)`);
  }

  // Generate blog listing page
  const blogIndexHtml = generateBlogIndex(posts);
  const blogIndexPath = path.join(BLOG_DIR, "index.html");
  fs.writeFileSync(blogIndexPath, blogIndexHtml, "utf-8");

  console.log(`\n  ✓ /blog/index.html  (${posts.length} post${posts.length !== 1 ? "s" : ""})`);
  console.log(`\nDone. Built ${posts.length} post${posts.length !== 1 ? "s" : ""}.`);
}

// ============================================================
// 6. Run
// ============================================================

try {
  build();
} catch (err) {
  console.error("Build failed:", err.message);
  process.exit(1);
}
