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
  email: "midaspen78@gmail.com",
  tiktok: "https://www.tiktok.com/@house_of_midaspen?_r=1&_t=ZN-96c3xSeosR4",
  novelflow: "https://www.novelflow.app/author/67149150",
} as const;

// ─── ABOUT PAGE STATS ───────────────────────────────────────
export const ABOUT_STATS = [
  { value: "3", label: "Published Novels" },
] as const;

// ─── ABOUT PAGE PILLARS ─────────────────────────────────────
export const ABOUT_PILLARS = [
  { title: "Story worlds", desc: "Werewolf kingdoms, dangerous Alphas, forbidden bonds, and hidden destinies." },
  { title: "Characters",   desc: "Survivors, rivals, second chances, and morally complicated love." },
  { title: "Genres",       desc: "Paranormal romance, dark romance, fantasy, and contemporary sports romance." },
  { title: "Reader promise", desc: "High-emotion plots, sharp turns, and cinematic scenes." },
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
  blurb: string;
  platforms: { name: Platform; url: string }[];
  featured?: boolean;
};

// ─── BOOKS ──────────────────────────────────────────────────
// Titles, descriptions, GoodNovel links and original artwork copied from
// thewisesage0/screenshot-to-pixel, branch yakira-springs-cinematic-export.
export const books: Book[] = [
  {
    title: "Knotting My Bully On Ice: Scentless Obsession 2",
    cover: "/images/books/knotting-my-bully-on-ice.jpg",
    genre: "MM Hockey Romance",
    tags: ["MM Romance", "Hockey", "Alpha"],
    tropes: ["revenge", "former bully", "hockey romance", "power reversal"],
    blurb: "Cole Martinez, a recessive Alpha and captain of the Rink Raiders, finally gets the chance to take revenge on his high school bully, Alan Thompson, who disappeared during their second year of college. But the captain might have mistaken who was really in control. He bullies Alan in public, only to get punished in his playroom.",
    featured: true,
    platforms: [
      { name: "GoodNovel", url: "https://www.goodnovel.com/book/Knotting-My-Bully-On-Ice-Scentless-Obsession-2_31001957600" },
    ],
  },
  {
    title: "A Nerd For The Hockey Alpha",
    cover: "/images/books/a-nerd-for-the-hockey-alpha.jpg",
    genre: "Hockey & Werewolf Romance",
    tags: ["Hockey", "Werewolf", "Paranormal Romance"],
    tropes: ["fated mates", "med-school heroine", "Alpha hockey captain", "hidden world"],
    blurb: "She's just a nerd focused on surviving med school, barely social. Calla Evernight is not interested in romance or drama or anything outside her textbooks. But all changes when Ronan Graymark, Alpha, star hockey player and captain of the Icewolves walks into her life and calls her \"Mate\". Calla wasn't even a wolf and had no idea they existed. Ronan's wolf is dying and she's the only one who can save him. Thrown into a hidden world of power, secrets and ancient bloodlines, Calla must uncover the truth and find out why her body craves the one person she swore to stay away from.",
    featured: true,
    platforms: [
      { name: "GoodNovel", url: "https://www.goodnovel.com/book/A-NERD-FOR-THE-HOCKEY-ALPHA_31001084367" },
    ],
  },
  {
    title: "99 Times Divorced: My Alpha Husband Wants Me Back",
    cover: "/images/books/99-times-divorced.jpg",
    genre: "Werewolf Romance",
    tags: ["Werewolf", "Alpha", "Marriage Drama"],
    tropes: ["fated mates", "divorce", "pregnancy", "pack politics", "escape"],
    blurb: "\"I don't want a child.\" The color drains from Jodie's face when her husband says those words. Her fated mate, Alpha Calden Ballard, the man she has loved for ten years and married for five, would do anything for her sister Enid—and nothing for her. After years of giving her blood to her sickly sister, Jodie finally chooses divorce. But on the very day she prepares to finalize it, she discovers she's pregnant. Calden refuses to let her go. Jodie must escape before her life disappears entirely—but how do you outplay a powerful Alpha who has already decided your fate?",
    featured: true,
    platforms: [
      { name: "GoodNovel", url: "https://www.goodnovel.com/book/99-TIMES-DIVORCED-My-Alpha-Husband-Wants-Me-Back_31001202998" },
    ],
  },
];

// ─── STORY REVIEW COPY ──────────────────────────────────────
// Editorial, book-focused review copy in the original Midas Pen card format.
// These are not platform ratings or attributed customer testimonials.
export const reviews = [
  { name: "Knotting My Bully On Ice", rating: 5, text: "Cole Martinez returns with a plan for revenge, but the power dynamic between him and Alan Thompson is anything but predictable. A tense MM hockey romance driven by old wounds and unexpected control.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "Knotting My Bully On Ice", rating: 5, text: "The captain of the Rink Raiders thinks he has the upper hand. The story turns that assumption into its central hook, building a sharp, high-stakes romance around a former bully and the man who came back for him.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "A Nerd For The Hockey Alpha", rating: 5, text: "Calla Evernight only wants to survive med school. Then Ronan Graymark calls her his mate, pulling her into a hidden world of wolves, ancient bloodlines and a bond neither of them can ignore.", ref: "A Nerd For The Hockey Alpha" },
  { name: "A Nerd For The Hockey Alpha", rating: 5, text: "A hockey captain with a dying wolf and a heroine who never knew werewolves existed give this romance a strong paranormal mystery at its heart.", ref: "A Nerd For The Hockey Alpha" },
  { name: "99 Times Divorced", rating: 5, text: "Jodie has spent years giving everything to a family that keeps choosing her sister. When she finally decides to leave her Alpha husband, a pregnancy changes the stakes and makes escape even more urgent.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
  { name: "99 Times Divorced", rating: 5, text: "A werewolf marriage drama about betrayal, pack politics and a woman fighting to reclaim control of her future from a powerful Alpha who refuses to let her go.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
] as const;
