// ============================================================
//  SITE DATA — Edit everything here
//  Reviews and brand info. Books live in Supabase (see src/lib/books.ts).
// ============================================================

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

// ─── ABOUT PAGE PILLARS ─────────────────────────────────────
export const ABOUT_PILLARS = [
  { title: "Story worlds", desc: "Hockey rinks, wolf packs, Alpha bonds, and complicated marriages." },
  { title: "Characters", desc: "Former bullies, unlikely mates, protective Alphas, and women choosing themselves." },
  { title: "Genres", desc: "MM hockey romance, hockey and werewolf romance, and werewolf romance." },
  { title: "Reader promise", desc: "High emotional stakes, dangerous loyalties, and stories built around difficult choices." },
] as const;

// ─── STORY REVIEW COPY ──────────────────────────────────────
// Editorial, book-focused review copy in the original Midas Pen card format.
// These are not platform ratings or attributed customer testimonials.
export const reviews = [
  { name: "Story spotlight", text: "Cole Martinez returns with a plan for revenge, but the power dynamic between him and Alan Thompson is anything but predictable. A tense MM hockey romance driven by old wounds and unexpected control.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "Story spotlight", text: "The captain of the Rink Raiders thinks he has the upper hand. The story turns that assumption into its central hook, building a sharp, high-stakes romance around a former bully and the man who came back for him.", ref: "Knotting My Bully On Ice: Scentless Obsession 2" },
  { name: "Story spotlight", text: "Calla Evernight only wants to survive med school. Then Ronan Graymark calls her his mate, pulling her into a hidden world of wolves, ancient bloodlines and a bond neither of them can ignore.", ref: "A Nerd For The Hockey Alpha" },
  { name: "Story spotlight", text: "A hockey captain with a dying wolf and a heroine who never knew werewolves existed give this romance a strong paranormal mystery at its heart.", ref: "A Nerd For The Hockey Alpha" },
  { name: "Story spotlight", text: "Jodie has spent years giving everything to a family that keeps choosing her sister. When she finally decides to leave her Alpha husband, a pregnancy changes the stakes and makes escape even more urgent.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
  { name: "Story spotlight", text: "A werewolf marriage drama about betrayal, pack politics and a woman fighting to reclaim control of her future from a powerful Alpha who refuses to let her go.", ref: "99 Times Divorced: My Alpha Husband Wants Me Back" },
] as const;
