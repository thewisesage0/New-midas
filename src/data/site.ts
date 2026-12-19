// ============================================================
//  SITE DATA — Edit everything here
//  Books, reviews, brand info, and stats
// ============================================================

// ─── IMAGE HELPER ───────────────────────────────────────────
// Resolves asset paths at build time via Vite.
// USAGE: assetUrl("books/book-1.jpg")
// If your file is named differently (e.g. "book 1.jpeg"), just change
// the string here. The folder is src/assets/.
// function assetUrl(path: string): string {
  // return new URL(`../assets/${path}`, import.meta.url).href;
// }

// ─── YAKIRA SPRINGS BOOK COVERS ──────────────────────────────
// Original artwork copied from the Yakira Springs cinematic-export GitHub branch.

// ─── BRAND ──────────────────────────────────────────────────
export const BRAND = {
  name: "Yakira Springs",
  short: "YAKIRA SPRINGS",
  tagline: "A Cinematic Storytelling Universe",
  credit: "Designed by Zenthros Cover and Design / Ascendify",
  whatsapp: "https://wa.me/2349121580470?text=" + encodeURIComponent("Hello Yakira Springs, I'd like to know more about your books."),
  email: "yakirasprings@yahoo.com",
  facebookPage: "https://www.facebook.com/yakirasprings",
  facebookPersonal: "https://www.facebook.com/share/1DthdwXxPn/",
  goodnovel: "https://www.goodnovel.com/author/141256121",
  novelflow: "https://www.novelflow.app/author/67149150",
} as const;

// ─── ABOUT PAGE STATS ───────────────────────────────────────
export const ABOUT_STATS = [
  { value: "3", label: "Published Novels" },
] as const;

// ─── ABOUT PAGE PILLARS ─────────────────────────────────────
export const ABOUT_PILLARS = [
  { title: "Story worlds", desc: "Hockey rinks, wolf packs, Alpha bonds, and complicated marriages." },
  { title: "Characters", desc: "Former bullies, unlikely mates, protective Alphas, and women choosing themselves." },
  { title: "Genres", desc: "MM hockey romance, hockey and werewolf romance, and werewolf romance." },
  { title: "Reader promise", desc: "High emotional stakes, dangerous loyalties, and stories built around difficult choices." },
] as const;

// ─── BOOK TYPES ─────────────────────────────────────────────
export type Platform =
  | "Wattpad" | "Inkitt" | "Webnovel" | "Amazon" | "Kobo" | "Kindle" | "Smashwords"
  | "NovelFlow" | "AnyStories" | "ReadInk" | "Novelol" | "GoodNovel";

export type Book = {
  title: string;
  cover: string;
  genre: string;
  tags: string[];
  tropes: string[];
  heroHook?: string;
  blurb: string;
  platforms: { name: Platform; url: string }[];
  featured?: boolean;
};

// ─── BOOKS ──────────────────────────────────────────────────
// Exact titles, descriptions, genres and GoodNovel links from
// thewisesage0/screenshot-to-pixel (yakira-springs-cinematic-export).
export const books: Book[] = [
  {
    title: "Knotting My Bully On Ice: Scentless Obsession 2",
    cover: "/images/books/knotting-my-bully-on-ice.jpg",
    genre: "MM Hockey Romance",
    tags: ["MM Romance","Hockey","Alpha"],
    heroHook: "A hockey captain × his former bully. Revenge, rivalry, and a reversal of power.",
    tropes: ["revenge","former bully","hockey romance","power reversal"],
    blurb: "Cole Martinez, a recessive Alpha and captain of the Rink Raiders, finally gets the chance to take revenge on his high school bully, Alan Thompson, who disappeared during their second year of college.\n\nBut the captain might have mistaken who was really in control.\n\nHe bullies Alan in public, only to get punished in his playroom.",
    featured: true,
    platforms: [{ name: "GoodNovel", url: "https://www.goodnovel.com/book/Knotting-My-Bully-On-Ice-Scentless-Obsession-2_31001957600" }],
  },
  {
    title: "A Nerd For The Hockey Alpha",
    cover: "/images/books/a-nerd-for-the-hockey-alpha.jpg",
    genre: "Hockey & Werewolf Romance",
    tags: ["Hockey","Werewolf","Paranormal Romance"],
    heroHook: "A med student × an Alpha hockey captain. A fated bond between two very different worlds.",
    tropes: ["fated mates","med-school heroine","Alpha hockey captain","hidden world"],
    blurb: "She's just a nerd focused on surviving med school, barely social. Calla Evernight is not interested in romance or drama or anything outside her textbooks. But all changes when Ronan Graymark, Alpha, star hockey player and captain of the Icewolves walks into her life and calls her \"Mate\"\n\nCalla wasn't even a wolf and had no idea they existed. Ronan's wolf is dying and she's the only one who can save him.\n\nThrown into hidden world of power, secrets and ancient bloodlines, Calla must uncover the truth and find out why her body craves the one person she swore to stay away from.",
    featured: true,
    platforms: [{ name: "GoodNovel", url: "https://www.goodnovel.com/book/A-NERD-FOR-THE-HOCKEY-ALPHA_31001084367" }],
  },
  {
    title: "99 Times Divorced: My Alpha Husband Wants Me Back",
    cover: "/images/books/99-times-divorced.jpg",
    genre: "Werewolf Romance",
    tags: ["Werewolf","Alpha","Marriage Drama"],
    heroHook: "A wife × her Alpha husband. A fractured marriage and a bond she is ready to leave.",
    tropes: ["fated mates","divorce","pregnancy","pack politics","escape"],
    blurb: "\"I don't want a child.\"\n\nThe color drains from Jodie’s face the moment those words leave her husband’s mouth. She thinks she misheard, until her sister Enid's words confirmed it.\n\nHer fated mate, Alpha Calden Ballard, the man she has loved for ten years and married for five, would do anything for Enid… and nothing for her.\n\nFor years, Jodie has been forced to give her blood to the sickly sister everyone adores. Until life itself began to drain from her and weaken her Wolf. And in a marriage where she is barely acknowledged, she finally chooses the only thing she still has control over:\n\nDivorce.\n\nBut on the very day she prepares to finalize it, she discovers she’s pregnant.\n\nCalden doesn’t care. He makes that clear. Enid’s well-being matters more to him than his own unborn pup.\n\nJodie plans to leave the pack for good, but Calden refuses to let her go.\n\nWhy would he? She’s the only match for Enid. The perfect tool her family wants.\n\nJodie must escape before her life disappears entirely.\n\nBut how do you outplay a powerful Alpha who has already decided your fate?",
    featured: true,
    platforms: [{ name: "GoodNovel", url: "https://www.goodnovel.com/book/99-TIMES-DIVORCED-My-Alpha-Husband-Wants-Me-Back_31001202998" }],
  }
];

// ─── STORY REVIEW COPY ──────────────────────────────────────
// Editorial, book-focused review copy in the original Midas Pen card format.
// These are not platform ratings or attributed customer testimonials.
export const reviews = [
  { name: "Story spotlight", rating: 5, text: "Cole Martinez returns with a plan for revenge, but the power dynamic between him and Alan Thompson is anything but predictable. A tense MM hockey romance driven by old wounds and unexpected control.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "Story spotlight", rating: 5, text: "The captain of the Rink Raiders thinks he has the upper hand. The story turns that assumption into its central hook, building a sharp, high-stakes romance around a former bully and the man who came back for him.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "Story spotlight", rating: 5, text: "Calla Evernight only wants to survive med school. Then Ronan Graymark calls her his mate, pulling her into a hidden world of wolves, ancient bloodlines and a bond neither of them can ignore.", ref: "A Nerd For The Hockey Alpha" },
  { name: "Story spotlight", rating: 5, text: "A hockey captain with a dying wolf and a heroine who never knew werewolves existed give this romance a strong paranormal mystery at its heart.", ref: "A Nerd For The Hockey Alpha" },
  { name: "Story spotlight", rating: 5, text: "Jodie has spent years giving everything to a family that keeps choosing her sister. When she finally decides to leave her Alpha husband, a pregnancy changes the stakes and makes escape even more urgent.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
  { name: "Story spotlight", rating: 5, text: "A werewolf marriage drama about betrayal, pack politics and a woman fighting to reclaim control of her future from a powerful Alpha who refuses to let her go.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
] as const;
