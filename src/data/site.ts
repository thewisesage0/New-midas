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

// ─── BOOK IMAGES (5 total) ──────────────────────────────────
// To swap: replace the file in src/assets/books/ and update the filename string below.
// Accepted formats: .jpg .jpeg .png .webp
import book1 from "@/assets/books/book-4.jpeg";
import book2 from "@/assets/books/book-1.jpeg";
import book3 from "@/assets/books/book-2.jpeg";
import book4 from "@/assets/books/book-3.jpeg";
import book5 from "@/assets/books/book-5.jpeg";

// ─── BRAND ──────────────────────────────────────────────────
export const BRAND = {
  name: "The House of Midas Pen",
  short: "MIDAS PEN",
  tagline: "A Cinematic Storytelling Universe",
  credit: "Designed by Zenthros Cover and Design / Ascendify",
  whatsapp: "https://wa.me/2349121580470?text=" + encodeURIComponent("Hello House of Midas Pen, I would like to book a cover design."),
  reviewUrl: "https://g.page/r/midas-pen/review",
  email: "midaspen78@gmail.com",
  tiktok: "https://www.tiktok.com/@house_of_midaspen?_r=1&_t=ZN-96c3xSeosR4",
  novelflow: "https://www.novelflow.app/author/67149150",
} as const;

// ─── ABOUT PAGE STATS ───────────────────────────────────────
export const ABOUT_STATS = [
  { value: "20000+", label: "Covers Designed" },
  { value: "5",    label: "Published Novels" },
  { value: "100%", label: "Made with Fire" },
] as const;

// ─── ABOUT PAGE PILLARS ─────────────────────────────────────
export const ABOUT_PILLARS = [
  { title: "Vision",     desc: "Cinematic. Masculine. Quiet luxury with fire underneath." },
  { title: "Method",     desc: "Story first. Light second. Typography last — and unforgiving." },
  { title: "Tools",      desc: "Photoshop, After Effects, custom composites, original photography." },
  { title: "Philosophy", desc: "A cover should make a reader stop breathing for half a second." },
] as const;

// ─── BOOK TYPES ─────────────────────────────────────────────
export type Platform =
  | "Wattpad" | "Inkitt" | "Webnovel" | "Amazon" | "Kobo" | "Kindle" | "Smashwords"
  | "NovelFlow" | "AnyStories" | "ReadInk" | "Novelol";

export type Book = {
  title: string;
  cover: string;
  genre: string;
  tags: string[];
  tropes: string[];
  blurb: string;
  rating: number;
  reviews: number;
  platforms: { name: Platform; url: string }[];
  featured?: boolean;
};

// ─── BOOKS ──────────────────────────────────────────────────
// 5 books. To add: add an assetUrl() line above and a new entry below.
// To change a cover: update the filename in the assetUrl() call for that book.
export const books: Book[] = [
  {
    title: "Rise of the Dormant Hybrid",
    cover: book1,
    genre: "Werewolf",
    tags: ["Werewolf", "Dark Romance", "Paranormal", "Fantasy"],
    tropes: ["fated mates", "wolfless heroine", "powerful alpha", "revenge quest", "enemies to lovers"],
    blurb: "Born wolfless and hunted after the brutal fall of her pack, Serena is driven by one purpose: vengeance for her slain parents. Desperate and alone, she seeks refuge with the most powerful Alpha in Elyndor, Kaidon — unaware that he is her fated mate. But Kaidon is no ordinary Alpha, and Serena's quest for revenge is only the beginning. As dark forces rise and secrets unravel, she's thrust into a battle far greater than anything she ever imagined. Will her unrelenting thirst for revenge consume her, or can she uncover the truth and embrace a destiny that could change the fate of Elyndor forever?",
    rating: 4.8,
    reviews: 3240,
    featured: true,
    platforms: [
      { name: "NovelFlow", url: "https://www.novelflow.app/novel/rise-dormant-hybrid?pid=share&uid=69e9bba5b55f491c6a7c4aca" },
    ],
  },
  {
    title: "Betrayed by Blood, Reborn in Fury",
    cover: book2,
    genre: "Dark Romance",
    tags: ["Werewolf", "Dark Romance", "Revenge", "Second Chance"],
    tropes: ["second chance", "time travel", "revenge arc", "morally grey heroine", "forbidden desire", "luna rising"],
    blurb: "I died wearing his mark. A barren wife. A discarded toy. A fool who bled for a man who betrayed me. The day I caught my Alpha buried between her thighs — his fangs marking her where mine should've been. When I uncovered a secret that could destroy him, they shot me dead. But death didn't stick. The Moon Goddess sent me back — dripping with fury and vengeance — to the day he proposed. This time? I'll play the perfect Luna. While he's lost in the heat of my body, I'll smile — because his empire is already crumbling in my hands. And there's the rival Alpha who's always watched me with dark, possessive eyes. Help me break him, and I'll let you do much more. Revenge so sweet, it's filthy.",
    rating: 4.9,
    reviews: 5810,
    featured: true,
    platforms: [
      { name: "AnyStories", url: "https://www.anystories.app/book/betrayed-by-blood-reborn-in-fury/680c5dfc4d0b59d62890cb6d?channel_type=30&media_source=book_share&campaign_name=69897e387077171ee81c51d0&campaign_id=69897e387077171ee81c51d0&adset_name=book_detail&adset_id=1" },
    ],
  },
  {
    title: "The Hockey Alpha's Fake Girlfriend",
    cover: book3,
    genre: "Romance",
    tags: ["Romance", "Contemporary", "New Adult", "Sports"],
    tropes: ["fake dating", "dangerous love interest", "hidden identity", "small vs powerful", "slow burn"],
    blurb: "Vivienne has always felt small. At home, she's trapped in pain she can't escape. At school, she hides in the shadows, counting the days until she can finally be free. But one choice shatters everything, leaving her broken and more alone than ever. Then there's Rafael. Dark. Untouchable. The boy everyone talks about but no one really knows. He should be the last person Vivienne gets close to, yet she can't look away. He pulls her in with a kind of danger that feels both terrifying and safe — like he sees the parts of her no one else can. But Rafael carries secrets that could destroy them both. And the closer Vivienne gets, the harder it is to tell if he's her way out… or the reason she never escapes.",
    rating: 4.7,
    reviews: 2190,
    featured: true,
    platforms: [
      { name: "ReadInk", url: "https://m.readink.app/stories/68fb2f230c0497c6778547ea/the-hockey-alpha-s-fake-girlfriend?utm_source=af_app_invites&inviter_id=698d79f73b72ca2ec478e3af&inviter_af_id=1770879475244-4119544042700043792" },
    ],
  },
  {
    title: "Rejected by the Alpha Heir, Mated to His Rival Brother",
    cover: book4,
    genre: "Werewolf",
    tags: ["Werewolf", "Romance", "Paranormal", "Rejection"],
    tropes: ["rejection", "forbidden mate", "rival alpha", "arranged marriage", "secret bond", "enemies to lovers"],
    blurb: "Ciara had one job: secure her engagement to the Alpha's heir. She failed. Rejected at the mating ball and left to freeze in the snow by her own father, she's saved by the last person she expected — Draven Stormclaw, the notorious bastard son everyone fears. His price for her rescue? Marriage. He claims he wants the scandal. But the way he looks at her — the careful touches, the fierce protection, the warmth hidden beneath his cold reputation — tells a different story. With her eighteenth birthday approaching — the day she'll finally sense her true mate — time is running out for secrets. Because some bonds are written in the stars. And some are forged in snow and desperation.",
    rating: 4.8,
    reviews: 4470,
    platforms: [
      { name: "Novelol", url: "https://www.novelol.com/goodnovel/share?bid=31001271702&uid=169507596&l=bookDetail&sc=fxrw_0_bookDetail&rd=2&type=3" },
    ],
  },
  {
    title: "Captive of the Feral Lycan King",
    cover: book5,
    genre: "Dark Romance",
    tags: ["Werewolf", "Dark Romance", "Paranormal", "Fantasy", "Lycan"],
    tropes: ["captive romance", "wolfless heroine", "feral alpha", "forbidden desire", "dark king", "sacrifice"],
    blurb: "She was sold to a monster… but what if he's the only one who can save her? Tessa was born wolfless, cast aside, and betrayed by the family who should have protected her. When she's offered as a sacrifice to the feared Feral Lycan King, everyone expects her to die like the others. But she doesn't. Against all odds, she survives his claim — and awakens something dangerous inside him. Something he refuses to let go. Now trapped in his dark world of power and madness, Tessa must fight to endure the beast who owns her… even as forbidden desire begins to burn between them. Yet shadows stir beyond the castle walls. Enemies whisper of war. And the greatest threat may not be the king who claimed her, but the secret buried deep within her soul.",
    rating: 4.9,
    reviews: 6120,
    platforms: [
      { name: "ReadInk", url: "https://m.readink.app/stories/68fb368b4427029f85b7e5bf/captive-of-the-feral-lycan-king?utm_source=af_app_invites&inviter_id=698d79f73b72ca2ec478e3af&inviter_af_id=1770879475244-4119544042700043792" },
    ],
  },
];


// ─── REVIEWS ────────────────────────────────────────────────
export const reviews = [
  { name: "Amara V.",   rating: 5, text: "His covers feel like film posters. They hijack your scroll and refuse to let go.",                         ref: "Cover commission — Dark Romance" },
  { name: "Kieran S.", rating: 5, text: "Midas Pen turned my manuscript into something I was finally proud to publish. Cinematic doesn't even cover it.", ref: "Captive of the Feral Lycan King — Cover" },
  { name: "Léa M.",    rating: 5, text: "Betrayed by Blood consumed me entirely. I read it twice in one sitting. Unforgettable.",                    ref: "Betrayed by Blood, Reborn in Fury — Reader" },
  { name: "Tomás R.",  rating: 5, text: "They understand story before they open Photoshop. That's the difference.",                                  ref: "Cinematic Deluxe Tier" },
  { name: "Iris H.",   rating: 5, text: "Every detail is intentional. Light, fog, typography — all of it serves the story.",                        ref: "Rise of the Dormant Hybrid — Cover" },
  { name: "Dario P.",  rating: 5, text: "I can trust readers to judge my book with the cover he made.", ref: "Cover commission"},
] as const;

