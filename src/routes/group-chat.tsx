import { Link } from "@tanstack/react-router";
import { MessageCircle, ShieldCheck, Sparkles, Users } from "lucide-react";
import { BRAND } from "@/data/site";
import { EmberField } from "@/components/EmberField";
import { SectionHeading } from "@/components/SectionHeading";

const inviteRequest = "https://wa.me/2349121580470?text=" + encodeURIComponent(
  "Hello Yakira Springs, I'd like to join the reader group chat. Please share the invite details."
);

const topics = [
  { icon: MessageCircle, title: "Chapter reactions", text: "Share the scenes that made you pause, gasp, or stay up for one more chapter." },
  { icon: Sparkles, title: "Character theories", text: "Debate motives, hidden loyalties, fated bonds, and the choices still to come." },
  { icon: Users, title: "Reader community", text: "Meet readers who enjoy romance, paranormal worlds, and high-stakes drama." },
];

export function GroupChatPage() {
  return (
    <>
      <section className="relative pt-40 pb-24 px-6 overflow-hidden border-b border-flame/10">
        <EmberField count={26} />
        <div className="relative mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="// The reader room"
            title="The story doesn't end at the last page."
            subtitle="A place for Yakira Springs readers to share reactions, theories, favourite characters, and the moments they cannot stop thinking about."
          />
          <div className="mt-10 flex flex-wrap gap-4">
            <a href={inviteRequest} target="_blank" rel="noreferrer" className="magnetic-glow inline-flex items-center gap-3 rounded-full border border-flame bg-flame/15 px-8 py-4 font-tech text-xs uppercase tracking-[0.25em] text-ivory glow-flame-sm">
              Request a group invite <span className="text-flame">↗</span>
            </a>
            <Link to="/books" className="inline-flex items-center rounded-full border border-ivory/20 px-8 py-4 font-tech text-xs uppercase tracking-[0.25em] text-ivory/80 hover:border-flame hover:text-ivory transition-colors">
              Find a book first
            </Link>
          </div>
        </div>
      </section>

      <section className="py-24 px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 md:grid-cols-3">
            {topics.map((topic) => {
              const Icon = topic.icon;
              return (
                <article key={topic.title} className="glass-dark rounded-xl border border-flame/15 p-7">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-flame/30 bg-flame/10 text-flame">
                    <Icon size={20} />
                  </span>
                  <h2 className="mt-6 font-display text-2xl tracking-wider text-ivory">{topic.title}</h2>
                  <p className="mt-3 font-sans text-sm leading-relaxed text-ivory/70">{topic.text}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
            <div className="glass-dark rounded-xl border border-flame/20 p-8">
              <div className="flex items-center gap-3 text-flame">
                <Users size={18} />
                <p className="font-tech text-[10px] uppercase tracking-[0.3em]">Community access</p>
              </div>
              <h2 className="mt-4 font-display text-3xl tracking-wider text-ivory">Request your invitation.</h2>
              <p className="mt-4 max-w-xl font-sans text-sm leading-relaxed text-ivory/70">
                The public group invite link has not been added to this site yet. Use the request button and Yakira Springs can share the current reader-group details with you directly.
              </p>
              <a href={inviteRequest} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 font-tech text-[10px] uppercase tracking-widest text-flame hover:text-ivory transition-colors">
                Request invite on WhatsApp ↗
              </a>
            </div>

            <div className="rounded-xl border border-border bg-secondary/40 p-8">
              <div className="flex items-center gap-3 text-flame">
                <ShieldCheck size={18} />
                <p className="font-tech text-[10px] uppercase tracking-[0.3em]">Room etiquette</p>
              </div>
              <ul className="mt-5 space-y-3 font-sans text-sm leading-relaxed text-ivory/70">
                <li>Mark spoilers so every reader can enjoy the reveal.</li>
                <li>Respect other readers and keep discussions welcoming.</li>
                <li>Keep conversations focused on books and the community.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
