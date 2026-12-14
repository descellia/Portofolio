import { research } from "@/lib/content";
import { WaveEdge } from "./Decor";
import { Depth } from "./Depth";
import { ResearchGraph } from "./ResearchGraph";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

export function Research() {
  const t = research.thesis;
  return (
    <section id="research" className="relative">
      <WaveEdge className="-mb-px block h-10 w-full bg-cream text-sea sm:h-16" />
      <div className="watercolor relative py-20 text-paper sm:py-28">
        <div className="container-x">
          <div className="relative">
            <SectionHeading tone="dark" eyebrow="Research" title={t.title} intro={t.summary} />
            <ResearchGraph />
          </div>

          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <Depth speed={-0.8}>
            <Reveal>
              <div className="rounded-3xl border border-paper/15 bg-paper/[0.06] p-7 backdrop-blur-sm">
                <p className="inline-flex items-center gap-2 rounded-full bg-paper/10 px-3 py-1 text-[0.7rem] uppercase tracking-[0.2em] text-sage">
                  <span className="h-1.5 w-1.5 rounded-full bg-sage" aria-hidden="true" />
                  {t.status}
                </p>
                <h3 className="mt-6 text-[0.7rem] uppercase tracking-[0.24em] text-sage">Dataset</h3>
                <p className="mt-2 font-serif text-2xl leading-snug">{t.data}</p>
                <h3 className="mt-7 text-[0.7rem] uppercase tracking-[0.24em] text-sage">Tools</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.tools.map((tool) => (
                    <span key={tool} className="rounded-full border border-paper/25 px-3 py-1 text-[0.78rem] text-mist">
                      {tool}
                    </span>
                  ))}
                </div>
                <p className="mt-7 border-t border-paper/15 pt-5 text-[0.9rem] leading-relaxed text-mist/80">{t.note}</p>
                <p className="mt-3 text-[0.9rem] leading-relaxed text-mist/80">{t.implementation}</p>
              </div>
            </Reveal>
            </Depth>

            <div>
              <h3 className="mb-4 text-[0.7rem] uppercase tracking-[0.24em] text-sage">Research plan</h3>
              <ol className="space-y-px overflow-hidden rounded-3xl border border-paper/15">
                {t.steps.map((s, i) => (
                  <Reveal key={s.title} delay={0.06 * i}>
                    <li className="flex gap-5 bg-paper/[0.04] p-6 transition-colors hover:bg-paper/[0.09]">
                      <span className="font-serif text-3xl leading-none text-sage">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h4 className="text-[0.75rem] font-medium uppercase tracking-[0.22em]">{s.title}</h4>
                        <p className="mt-2 text-[0.97rem] leading-relaxed text-mist/85">{s.text}</p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
      <WaveEdge className="-mt-px block h-10 w-full bg-paper text-sea sm:h-16" flip />
    </section>
  );
}
