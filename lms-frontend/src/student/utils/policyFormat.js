// Display-only helpers: turn the stored plain-text policy into structured sections.
// The stored text is never modified, so the recorded SHA-256 stays valid.
const HEADING_RE = /^(\d+)\.\s+(.+)$/;
const BULLET_RE = /^\s*[-•*]\s+(.*)$/;

export function parsePolicy(content = "") {
    const lines = String(content).replace(/\r/g, "").split("\n");
    const sections = [];
    let current = null;
    let paragraph = [];
    let list = null;

    const ensure = () => {
        if (!current) {
            current = { key: "intro", number: null, title: "Overview", blocks: [] };
            sections.push(current);
        }
        return current;
    };
    const flushParagraph = () => {
        if (paragraph.length) {
            ensure().blocks.push({ type: "p", text: paragraph.join(" ") });
            paragraph = [];
        }
    };
    const flushList = () => {
        if (list) {
            ensure().blocks.push({ type: "ul", items: list });
            list = null;
        }
    };

    lines.forEach((raw) => {
        const line = raw.trim();

        if (!line) {
            flushParagraph();
            flushList();
            return;
        }

        const heading = line.match(HEADING_RE);
        if (heading && heading[2] === heading[2].toUpperCase()) {
            flushParagraph();
            flushList();
            current = {
                key: `s-${heading[1]}`,
                number: heading[1],
                title: heading[2],
                blocks: []
            };
            sections.push(current);
            return;
        }

        const bullet = raw.match(BULLET_RE);
        if (bullet) {
            flushParagraph();
            list = list || [];
            list.push(bullet[1].trim());
            return;
        }

        // Preamble lines (company name, title, version) are shown in the header already.
        if (!current) {
            return;
        }

        flushList();
        paragraph.push(line);
    });

    flushParagraph();
    flushList();

    // Fallback: no numbered headings found -> show whole text as plain paragraphs.
    if (!sections.length) {
        const blocks = String(content)
            .split(/\n{2,}/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((text) => ({ type: "p", text }));
        return [{ key: "all", number: null, title: "Document", blocks }];
    }

    return sections;
}

// Turns "INFORMATION WE MAY COLLECT" into "Information We May Collect" (display only).
const SMALL_WORDS = new Set(["and", "of", "the", "to", "for", "in", "on", "or", "a", "an", "at", "by"]);
const ACRONYMS = new Set(["EVA", "IT", "ID", "IP", "FAQ"]);
export const toTitle = (text = "") =>
    text
        .split(" ")
        .map((w, i) => {
            if (ACRONYMS.has(w)) return w;
            const lower = w.toLowerCase();
            return i > 0 && SMALL_WORDS.has(lower)
                ? lower
                : lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(" ");
