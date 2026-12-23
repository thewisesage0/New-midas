import { unzipSync } from "fflate";

export type IndexedChapter = {
  chapter_number: number;
  part_number: number;
  chapter_title: string;
  content: string;
};

function normaliseText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function resolveZipPath(baseFile: string, relativePath: string) {
  const base = baseFile.split("/").slice(0, -1);
  const path = relativePath.split("#")[0].split("?")[0];
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") base.pop();
    else base.push(decodeURIComponent(part));
  }
  return base.join("/");
}

async function extractPdf(file: File) {
  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const document = await task.promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const page = await document.getPage(pageNumber);
    const text = await page.getTextContent();
    const items = text.items as Array<{ str?: string; hasEOL?: boolean }>;
    const lines = items.map(item => (item.str || "") + (item.hasEOL ? "\n" : " ")).join("").trim();
    pages.push(lines);
    page.cleanup();
  }
  await task.destroy();
  return pages.join("\n\n");
}

async function extractDocx(file: File) {
  const mammothModule = await import("mammoth");
  const mammoth = (mammothModule as any).default ?? mammothModule;
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

function extractEpub(file: File) {
  return file.arrayBuffer().then(buffer => {
    const archive = unzipSync(new Uint8Array(buffer));
    const decoder = new TextDecoder();
    const containerBytes = archive["META-INF/container.xml"];
    if (!containerBytes) throw new Error("This ePub is missing its package manifest.");
    const container = new DOMParser().parseFromString(decoder.decode(containerBytes), "application/xml");
    const packagePath = container.querySelector("rootfile")?.getAttribute("full-path");
    if (!packagePath || !archive[packagePath]) throw new Error("Could not find the ePub reading order.");

    const packageDocument = new DOMParser().parseFromString(decoder.decode(archive[packagePath]), "application/xml");
    const manifest = new Map<string, string>();
    packageDocument.querySelectorAll("manifest item").forEach(item => {
      const id = item.getAttribute("id");
      const href = item.getAttribute("href");
      if (id && href) manifest.set(id, resolveZipPath(packagePath, href));
    });

    const readingOrder: string[] = [];
    packageDocument.querySelectorAll("spine itemref").forEach(item => {
      const id = item.getAttribute("idref");
      const path = id ? manifest.get(id) : null;
      if (path) readingOrder.push(path);
    });

    const chapters: string[] = [];
    for (const path of readingOrder) {
      const entry = archive[path];
      if (!entry) continue;
      const document = new DOMParser().parseFromString(decoder.decode(entry), "text/html");
      document.querySelectorAll("script,style,nav,svg").forEach(node => node.remove());
      const text = document.body?.innerText || document.body?.textContent || "";
      if (text.trim()) chapters.push(text.trim());
    }
    return chapters.join("\n\n");
  });
}

export async function extractManuscriptText(file: File): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  let raw = "";
  if (extension === "pdf") raw = await extractPdf(file);
  else if (extension === "docx") raw = await extractDocx(file);
  else if (extension === "epub") raw = await extractEpub(file);
  else if (extension === "txt" || extension === "md") raw = await file.text();
  else throw new Error("Use a PDF, Word .docx, ePub, .txt or .md manuscript.");

  const cleaned = normaliseText(raw);
  if (cleaned.length < 100) {
    throw new Error("No readable manuscript text was found. This may be a scanned PDF; export it with selectable text or use a Word/ePub/text file.");
  }
  return cleaned;
}

const wordNumbers: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};

function chapterNumberFromHeading(heading: string, fallback: number) {
  if (/prologue/i.test(heading)) return 0;
  if (/epilogue/i.test(heading)) return 999999;
  const digits = heading.match(/\d+/);
  if (digits) return Number(digits[0]);
  const roman = heading.match(/chapter\s+([ivxlcdm]+)\b/i)?.[1];
  if (roman) {
    const values: Record<string, number> = { i:1,v:5,x:10,l:50,c:100,d:500,m:1000 };
    let total = 0;
    for (let i = 0; i < roman.length; i++) {
      const current = values[roman[i]] || 0;
      const next = values[roman[i + 1]] || 0;
      total += current < next ? -current : current;
    }
    if (total > 0 && total < 1000) return total;
  }
  const words = heading.toLowerCase().replace(/^(chapter|chapitre)\s+/, "").match(/[a-z]+/g) || [];
  const hundredAt = words[1] === "hundred" ? 1 : -1;
  if (hundredAt > 0 && (wordNumbers[words[0] ?? ""] ?? 0) < 10) {
    const rest = words.slice(2).filter(word => word !== "and");
    return (wordNumbers[words[0] ?? ""] ?? 0) * 100 + smallNumber(rest[0], rest[1]);
  }
  return smallNumber(words[0], words[1]) || fallback;
}

function smallNumber(first = "", second = "") {
  const tens = wordNumbers[first] || 0;
  const ones = wordNumbers[second] || 0;
  return tens >= 20 && tens % 10 === 0 && ones > 0 && ones < 10 ? tens + ones : tens;
}

const EPILOGUE = 999999;

export type ManuscriptIndex = {
  chapters: IndexedChapter[];
  /** Highest chapter a reader can choose; 0 when reader chat must stay locked. */
  chapterCount: number;
  hasEpilogue: boolean;
  problem: string | null;
};

export function indexManuscript(text: string): ManuscriptIndex {
  const clean = normaliseText(text);
  const headingRegex = /^\s*(?:(?:chapter|chapitre)\s+(?:\d+|[ivxlcdm]+|[a-z]+(?:[\s-]+[a-z]+)?)\b[^\n]{0,120}|prologue|epilogue)\s*$/gim;
  const headings = [...clean.matchAll(headingRegex)];
  const sections: Array<{ title: string; body: string; fallback: number }> = [];

  if (headings.length === 0) {
    sections.push({ title: "Whole manuscript (no chapter headings detected)", body: clean, fallback: 1 });
  } else {
    const firstIndex = headings[0].index ?? 0;
    if (firstIndex > 0 && clean.slice(0, firstIndex).trim()) {
      sections.push({ title: "Opening", body: clean.slice(0, firstIndex).trim(), fallback: 0 });
    }
    headings.forEach((heading, index) => {
      const start = heading.index ?? 0;
      const end = index + 1 < headings.length ? (headings[index + 1].index ?? clean.length) : clean.length;
      const title = heading[0].trim().replace(/\s+/g, " ");
      sections.push({ title, body: clean.slice(start + heading[0].length, end).trim(), fallback: index + 1 });
    });
  }

  const numbered = sections.map(section => ({ ...section, number: chapterNumberFromHeading(section.title, section.fallback) }));

  // A table of contents is a run of headings with almost no text, after which numbering starts again.
  const start = numbered[0]?.title === "Opening" ? 1 : 0;
  let tail = start;
  while (tail < numbered.length && numbered[tail].body.length < 200) tail++;
  if (tail - start >= 2 && tail + 1 < numbered.length && numbered[tail + 1].number <= numbered[tail].number) {
    for (let i = start; i <= tail; i++) Object.assign(numbered[i], { number: 0, title: "Opening" });
  }

  // Spoiler protection relies on numbers only ever moving forward through the book.
  let highest = 0;
  let seenEpilogue = false;
  let inOrder = true;
  for (const section of numbered) {
    if (!section.body || section.number === 0) continue;
    if (section.number === EPILOGUE) { seenEpilogue = true; continue; }
    if (seenEpilogue || section.number < highest) inOrder = false;
    highest = Math.max(highest, section.number);
  }
  // The epilogue becomes the step after the last chapter, so finished readers can reach it.
  if (inOrder && highest > 0) {
    for (const section of numbered) if (section.number === EPILOGUE) section.number = highest + 1;
  }

  const indexed: IndexedChapter[] = [];
  for (const section of numbered) {
    if (!section.body) continue;
    const chapterNumber = section.number;
    const maxPartLength = 6500;
    const paragraphs = section.body.split(/\n\s*\n/);
    let current = "";
    let part = 1;
    const pushPart = () => {
      if (!current.trim()) return;
      indexed.push({
        chapter_number: chapterNumber,
        part_number: part++,
        chapter_title: section.title.slice(0, 160),
        content: current.trim(),
      });
      current = "";
    };
    for (const paragraph of paragraphs) {
      const block = paragraph.trim();
      if (!block) continue;
      if (current.length + block.length + 2 > maxPartLength && current) pushPart();
      if (block.length > maxPartLength) {
        for (let offset = 0; offset < block.length; offset += maxPartLength) {
          if (current) pushPart();
          current = block.slice(offset, offset + maxPartLength);
          pushPart();
        }
      } else {
        current += (current ? "\n\n" : "") + block;
      }
    }
    pushPart();
  }

  if (indexed.length === 0) throw new Error("No chapter text could be indexed from this manuscript.");
  if (indexed.length > 1200) throw new Error("This manuscript created too many text sections. Please upload a smaller or cleaner file.");
  const problem = headings.length === 0 || highest === 0
    ? "No chapter headings were detected."
    : !inOrder ? "Chapter numbers repeat or go backwards (for example, numbering restarts in a new part)." : null;
  return {
    chapters: indexed,
    chapterCount: problem ? 0 : highest + (seenEpilogue ? 1 : 0),
    hasEpilogue: seenEpilogue,
    problem,
  };
}
