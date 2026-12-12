import React from 'react';
import type { SyncEventId } from '../../components/EventCardsGrid';
import {
  COD4_INTRA_RULES,
  GAME_DESIGN_CRITERIA,
  ODYSSEY_TOPICS,
  VALORANT_INTER_RULES,
} from './mobileConfig';

const MBullet = () => (
  <span
    className="mt-[9px] w-1.5 h-1.5 rounded-full shrink-0"
    style={{
      backgroundColor: 'var(--m-bright)',
      boxShadow: '0 0 8px var(--m-bright)',
    }}
  />
);

const MSectionHeading = ({ children }: { children: React.ReactNode }) => (
  <h2
    className="text-[12.5px] font-bold uppercase tracking-[0.14em] pb-1.5 border-b border-white/[0.09] mb-2.5"
    style={{ color: 'var(--m-bright)' }}
  >
    {children}
  </h2>
);

const MSmallBullet = () => (
  <span
    className="mt-[7px] w-1.5 h-1.5 rounded-full shrink-0"
    style={{ backgroundColor: 'var(--m-bright)' }}
  />
);

export function renderMobileRulePage(
  compId: SyncEventId,
  pageIdx: number,
  aspectDivision: 'inter' | 'intra',
  activeGameGenreTip: 'roguelike' | 'boss-rush' | null,
  setActiveGameGenreTip: React.Dispatch<React.SetStateAction<'roguelike' | 'boss-rush' | null>>
) {
  if (compId === 'graphic-design') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-3">
            <MSectionHeading>1. DESIGN CATEGORIES</MSectionHeading>
            <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
              Participants may choose one of the following design challenges:
            </p>
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border"
                    style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}
                  >
                    A
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Villain-Led Movie Teaser Poster
                  </span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Create a cinematic teaser poster centred on the primary antagonist of an upcoming fictional film. The design should establish the villain&apos;s identity, evoke the film&apos;s atmosphere and create intrigue among potential audiences.
                </p>
                <div className="pt-0.5 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1.5 text-[12.5px] text-zinc-200 leading-[1.5] text-left">
                    <li className="flex items-start gap-2"><MSmallBullet /><span>High-resolution, print-ready poster in PDF format.</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Digital-viewing version in JPG or PNG format (RGB).</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>All visual elements must be composed into a single final poster design.</span></li>
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border"
                    style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}
                  >
                    B
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Social Media Poster – NEO
                  </span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Design an engaging promotional social media poster for NEO, a next-generation fitness wearable. The design should communicate the product&apos;s identity, highlight its appeal and capture the attention of its intended target audience.
                </p>
                <div className="pt-0.5 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1.5 text-[12.5px] text-zinc-200 leading-[1.5] text-left">
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Digital poster in 1080 × 1350 px (4:5 aspect ratio).</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Final export in PNG or JPG format (RGB).</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>The design must be optimised for social media viewing.</span></li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>2. PARTICIPATION REQUIREMENTS</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Students from Grades 6–13 of Dharmaraja College and other schools are eligible to participate.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participation is strictly individual. Team submissions are not permitted.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Multiple participants from the same school are welcome.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All participants must complete the official registration process before the specified deadline.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each participant may submit only one entry.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    if (pageIdx === 1) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>3. DESIGN GUIDELINES</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>All designs must be created digitally using professional graphic design software such as Adobe Photoshop, Adobe Illustrator, Figma or equivalent applications.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants must select one of the two design categories and create their poster according to its respective requirements.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Designs must be original. Plagiarism, copied artwork or the unauthorised use of existing poster templates will result in disqualification.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants may use photographs, illustrations, textures and other visual assets, provided they have the appropriate rights to use them.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>AI-generated assets are permitted only as minor supporting elements, never as a complete poster. If AI is used in assets only, participants must submit a disclosure note explaining its role and providing the prompts used. Entries flagged during judging may be checked by SynthID and disqualified if they do not meet originality rules.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>4. SUBMISSION GUIDELINES</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Export the final poster in the required formats specified under the selected design category and the editorial document such as PSDs and the assets in a subfolder.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Include all required submission files in a single <strong className="text-white">.RAR</strong> archive.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Name the archive using the format: <code className="px-1.5 py-0.5 rounded bg-white/10 text-[12px] font-semibold text-white break-all">GraphicDesign_SchoolName_YourName.rar</code> (Example: <code className="text-[12px] text-zinc-300 break-all">GraphicDesign_DharmarajaCollege_YourName.rar</code>).</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Upload the archive to Google Drive and ensure that its sharing permissions are set to <strong className="text-white">Anyone with the link – Viewer</strong>.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Submit the Google Drive sharing link through the official SYNC website: <strong className="text-white">sync.dharmaraja.lk</strong>.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Submissions received after the official deadline will not be considered.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4 mobile-fade-in">
        <section className="space-y-3">
          <MSectionHeading>5. EVALUATION CRITERIA</MSectionHeading>
          <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
            All entries will be evaluated based on the following five common criteria:
          </p>
          <ol className="space-y-2.5 text-[13.5px] text-zinc-200/95 leading-relaxed">
            {[
              'Visual Composition & Layout',
              'Typography & Information Hierarchy',
              'Creativity & Originality',
              'Theme Alignment & Communication',
              'Theme, Atmosphere & Feel',
            ].map((title, idx) => (
              <li
                key={title}
                className="rounded-xl bg-white/[0.03] border border-white/[0.08] px-4 py-3.5 flex items-center gap-3"
              >
                <span className="font-bold text-xs tabular-nums shrink-0" style={{ color: 'var(--m-bright)' }}>
                  0{idx + 1}
                </span>
                <div className="font-semibold text-white text-[13.5px]">{title}</div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    );
  }

  if (compId === 'logo-design') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-3">
            <MSectionHeading>1. DESIGN CATEGORIES</MSectionHeading>
            <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
              Participants may choose one of the following design challenges:
            </p>
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}>A</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Spice Lane – Brand Reimagining</span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Rebrand Spice Lane, an established culinary brand seeking to expand its presence in modern global markets.
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}>B</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Orbitly – Startup Logo Design</span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Develop a distinctive brand identity for Orbitly, a technology startup specialising in automated cloud workflow management.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>2. PARTICIPATION REQUIREMENTS</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Students from Grades 6–13 of Dharmaraja College and other schools are eligible to participate.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participation is strictly individual. Team submissions are not permitted.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Multiple participants from the same school are welcome.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All participants must complete the official registration process before the specified deadline.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each participant may submit only one entry.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    if (pageIdx === 1) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>3. DESIGN GUIDELINES</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>All logos must be created digitally using professional design software such as Adobe Illustrator, Adobe Photoshop, Figma or equivalent applications.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each submission must include both full-colour and monochrome versions of the logo.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Designs must be scalable and adaptable to different applications, ranging from small digital icons to large-format prints.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All submissions must be entirely original. Plagiarism, AI usage, copied designs or the use of pre-made logo templates will result in disqualification.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each submission must include a brief design statement explaining the concept, inspiration and creative direction behind the logo.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>4. SUBMISSION GUIDELINES</MSectionHeading>
            <p className="text-[13.5px] text-zinc-300">Export and submit the following files:</p>
            <ol className="space-y-1.5 text-[13.5px] text-zinc-200 pl-0.5 leading-[1.5]">
              <li><strong className="text-white">1.</strong> Editable vector master file (<code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.AI</code> or <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.SVG</code>).</li>
              <li><strong className="text-white">2.</strong> Logo presentation board (<code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.PDF</code>).</li>
              <li><strong className="text-white">3.</strong> Full-colour logo preview (<code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.PNG</code>).</li>
              <li><strong className="text-white">4.</strong> Monochrome logo preview (<code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.PNG</code>).</li>
            </ol>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] pt-1.5 text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Compress all required submission files into a single <strong className="text-white">.RAR</strong> archive named <code className="px-1.5 py-0.5 rounded bg-white/10 text-[12px] font-semibold text-white break-all">Logo_SchoolName_YourName.rar</code> (Example: <code className="text-[12px] text-zinc-300 break-all">Logo_DharmarajaCollege_YourName.rar</code>).</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Upload the archive to Google Drive and ensure sharing permissions are set to <strong className="text-white">Anyone with the link – Viewer</strong>.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Submit the Google Drive sharing link through <strong className="text-white">sync.dharmaraja.lk</strong> before the official deadline.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4 mobile-fade-in">
        <section className="space-y-3">
          <MSectionHeading>5. EVALUATION CRITERIA</MSectionHeading>
          <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
            All entries will be assessed according to the following five criteria:
          </p>
          <div className="rounded-2xl border border-white/[0.1] bg-white/[0.025] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
              <span className="text-[11.5px] font-bold uppercase tracking-wider text-white">
                Brand Identity Assessment Matrix
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                100 POINTS
              </span>
            </div>
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <th className="px-3.5 py-2.5">Evaluation Criteria</th>
                  <th className="px-3.5 py-2.5 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-200">
                {[
                  ['Concept Originality & Relevance', 30],
                  ['Design Quality & Visual Appeal', 25],
                  ['Scalability & Versatility', 20],
                  ['Technical Execution & Accuracy', 15],
                  ['Presentation & Documentation', 10],
                ].map(([label, pct]) => (
                  <tr key={label as string}>
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium leading-snug">{label}</div>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, var(--m-deep), var(--m-bright))',
                          }}
                        />
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right align-middle">
                      <span
                        className="inline-block px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums border"
                        style={{
                          borderColor: 'rgba(var(--m-rgb), 0.35)',
                          background: 'rgba(var(--m-rgb), 0.12)',
                          color: 'var(--m-bright)',
                        }}
                      >
                        {pct}%
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-white/[0.05] font-bold text-white">
                  <td className="px-3.5 py-2.5 text-xs uppercase tracking-wider">Total Score</td>
                  <td className="px-3.5 py-2.5 text-right font-extrabold tabular-nums" style={{ color: 'var(--m-bright)' }}>
                    100%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (compId === 'video-editing') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>1. ELIGIBILITY &amp; GENERAL GUIDELINES</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Participation:</strong> Open to individual editors only. Team submissions are not permitted. Only one submission per participant is permitted.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants must choose either prompt A or prompt B from the official competition prompts.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Software:</strong> Any non-linear editing (NLE) software is permitted, including Adobe Premiere Pro, DaVinci Resolve, After Effects, Final Cut Pro and CapCut Desktop.</span></li>
            </ul>
          </section>

          <section className="space-y-3">
            <MSectionHeading>COMPETITION PROMPTS</MSectionHeading>
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}>A</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">BrightLoop Product Intro Video</span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Edit a dynamic 30-to-60-second product introduction video for &quot;BrightLoop&quot;, a smart lighting solution.
                </p>
                <div className="pt-0.5 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1.5 text-[12.5px] text-zinc-200 leading-[1.5] text-left">
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Final MP4 export (1080p, 16:9 landscape, 1920 × 1080).</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Project-file archive link containing the native project, source assets and supporting verification files.</span></li>
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--m-bright)', color: 'var(--m-bright)', background: 'rgba(255,255,255,0.04)' }}>B</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">NEO Fitness Wristband Teaser Video</span>
                </div>
                <p className="text-[13px] text-zinc-200/95 leading-[1.55] text-justify">
                  <strong className="text-white">Objective:</strong> Create a 30–60-second high-energy video promoting the upcoming launch of the NEO Fitness Wristband. Participants have creative freedom in storytelling, visual direction, editing style, music, transitions and promotional approach.
                </p>
                <div className="pt-0.5 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1.5 text-[12.5px] text-zinc-200 leading-[1.5] text-left">
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Final MP4 export (9:16 vertical aspect ratio, 1080 × 1920, H.264).</span></li>
                    <li className="flex items-start gap-2"><MSmallBullet /><span>Project-file archive link containing the native project, source assets and supporting verification files.</span></li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>SOURCE MATERIAL &amp; AI POLICY</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>No raw footage or assets will be provided.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants may use non-copyrighted or royalty-free stock footage, self-shot clips and AI-generated video/audio clips.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Full AI-automated editing tools, including AI auto-cutters, one-click templates and prompts that generate the entire finished video, are strictly prohibited.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>AI-generated narration or other AI-generated audio elements must be disclosed where applicable.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants must ensure all third-party assets are legally usable. Any AI-generated assets must include the prompts used, which clips they appear in, and how they are used.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    if (pageIdx === 1) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>2. TECHNICAL &amp; SUBMISSION SPECIFICATIONS</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Resolution &amp; Format:</strong> 1080p • <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.MP4</code> (H.264 codec).</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Final Video File Size:</strong> Must be below 1 GB.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Total Source Assets and Supporting Files:</strong> Must be below 2 GB.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">File Naming Convention:</strong> <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold text-white break-all">ParticipantName_OptionA/B_SchoolName.mp4</code></span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Content Restrictions:</strong> Explicit, offensive or inappropriate content is prohibited.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>PROJECT FILE VERIFICATION &amp; DISQUALIFICATION</MSectionHeading>
            <p className="text-[13.5px] text-zinc-300">Participants must submit a project-file archive link containing:</p>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>The native editing project file, such as <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.prproj</code>, <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.drp</code> or <code className="text-[12px] bg-white/10 px-1.5 py-0.5 rounded font-semibold">.aep</code>.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>3 Screenshots of the editing timeline.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All source assets used in the final video (uploaded to Drive and submitted with the final video).</span></li>
            </ul>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3.5 text-[12.5px] text-zinc-300 leading-[1.55] space-y-1.5 text-left">
              <div>• Videos falling outside the specified rules and limits for their chosen option will receive a point deduction.</div>
              <div>• Any entry found using unauthorised copyrighted assets, missing required project verification files or fully automated AI edits will be disqualified. The judges&apos; decision is final.</div>
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4 mobile-fade-in">
        <section className="space-y-3">
          <MSectionHeading>3. SCORING RUBRIC (100 POINTS)</MSectionHeading>
          <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
            All entries will be assessed according to the following common rubric:
          </p>
          <div className="rounded-2xl border border-white/[0.1] bg-white/[0.025] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
              <span className="text-[11.5px] font-bold uppercase tracking-wider text-white">
                Video Editing Assessment Matrix
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                100 POINTS
              </span>
            </div>
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <th className="px-3.5 py-2.5">Evaluation Criteria</th>
                  <th className="px-3.5 py-2.5 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-200">
                {[
                  ['Visual Impact & Energy', 35],
                  ['Audio-Visual Syncing', 25],
                  ['Visual Transitions & Colour Grading', 20],
                  ['Brand Messaging Clarity', 20],
                ].map(([label, pct]) => (
                  <tr key={label as string}>
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium leading-snug">{label}</div>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: 'linear-gradient(90deg, var(--m-deep), var(--m-bright))',
                          }}
                        />
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-right align-middle">
                      <span
                        className="inline-block px-2 py-0.5 rounded-lg text-xs font-bold tabular-nums border"
                        style={{
                          borderColor: 'rgba(var(--m-rgb), 0.35)',
                          background: 'rgba(var(--m-rgb), 0.12)',
                          color: 'var(--m-bright)',
                        }}
                      >
                        {pct}%
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-white/[0.05] font-bold text-white">
                  <td className="px-3.5 py-2.5 text-xs uppercase tracking-wider">Total Score</td>
                  <td className="px-3.5 py-2.5 text-right font-extrabold tabular-nums" style={{ color: 'var(--m-bright)' }}>
                    100%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (compId === 'game-design') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-4 mobile-fade-in">
          <section className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2.5">
            <MSectionHeading>ELIGIBILITY</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants may compete individually or in teams of up to four members.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Both individual and team entries are permitted.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Individual participants and teams must compete in only one entry within the Game Design Challenge.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All team members must contribute to the development of the game.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each registered participant may be part of only one Game Design Challenge entry.</span></li>
            </ul>
          </section>

          <section className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2.5">
            <MSectionHeading>THEME AND GAME GENRE</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5">
                <MBullet />
                <span>
                  Participants may create a game based on any theme or concept, provided it includes{' '}
                  <strong className="text-white">Fantasy / Magical</strong> elements.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MBullet />
                <span>
                  The game must follow either the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveGameGenreTip((p) => (p === 'roguelike' ? null : 'roguelike'))}
                    className="font-semibold underline decoration-dotted underline-offset-4 cursor-pointer"
                    style={{ color: 'var(--m-bright)' }}
                  >
                    Roguelike
                  </button>{' '}
                  or{' '}
                  <button
                    type="button"
                    onClick={() => setActiveGameGenreTip((p) => (p === 'boss-rush' ? null : 'boss-rush'))}
                    className="font-semibold underline decoration-dotted underline-offset-4 cursor-pointer"
                    style={{ color: 'var(--m-bright)' }}
                  >
                    Boss-Rush
                  </button>{' '}
                  genre.
                </span>
              </li>
            </ul>
            {activeGameGenreTip && (
              <div className="rounded-xl border border-cyan-400/35 bg-cyan-950/40 px-3 py-2.5 text-[12.5px] text-cyan-100 leading-snug">
                <strong className="uppercase tracking-wider text-cyan-300 block text-[10.5px] mb-0.5">
                  {activeGameGenreTip === 'roguelike' ? 'ROGUELIKE' : 'BOSS RUSH'}
                </strong>
                {activeGameGenreTip === 'roguelike'
                  ? 'Play random levels, die permanently, and restart stronger each run.'
                  : 'Single level game with Fight giant bosses back-to-back'}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2">
            <MSectionHeading>GAME ENGINE</MSectionHeading>
            <p className="text-[13.5px] text-zinc-200/95 leading-[1.55] text-justify">
              Participants may use any 2D/3D game engine or development platform, including{' '}
              <strong className="text-white">Godot</strong>, <strong className="text-white">Unity</strong>,{' '}
              <strong className="text-white">GDevelop</strong> or other suitable alternatives.
            </p>
          </section>
        </div>
      );
    }

    if (pageIdx === 1) {
      return (
        <div className="space-y-4 mobile-fade-in">
          <section className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-2.5">
            <MSectionHeading>ASSET POLICY</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>Third-party assets, including sprites, models, textures, sound effects, music and other resources, are permitted. Participants must credit the original creators of third-party assets used in their games.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>The submitted game must demonstrate original development and meaningful creative contribution from the participating individual or team. Changing only the title, sprites or other superficial elements of an existing open-source game does not constitute an original submission.</span></li>
            </ul>
          </section>

          <section className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-3.5 space-y-3">
            <MSectionHeading>SUBMISSION REQUIREMENTS</MSectionHeading>
            <p className="text-[13.5px] text-zinc-200/95 leading-[1.55]">
              Participants must submit their games through <strong className="text-white">itch.io</strong> and{' '}
              <strong className="text-white">GitHub</strong>.
            </p>

            <div className="space-y-3 text-[13px] text-zinc-200/95 leading-[1.5] text-left">
              <div className="space-y-1">
                <h3 className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--m-bright)' }}>
                  itch.io Submission:
                </h3>
                <ul className="space-y-1.5 pl-0.5">
                  <li className="flex items-start gap-2.5"><MBullet /><span>Upload the game to itch.io as a downloadable Windows build in .ZIP format.</span></li>
                </ul>
              </div>

              <div className="space-y-1">
                <h3 className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--m-bright)' }}>
                  Build:
                </h3>
                <ul className="space-y-1.5 pl-0.5">
                  <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">Windows:</strong> Must include a runnable .exe and all required files.</span></li>
                  <li className="flex items-start gap-2.5"><MBullet /><span><strong className="text-white">macOS:</strong> Must include a runnable .app bundle (or archive) and all required files.</span></li>
                </ul>
              </div>

              <div className="space-y-1">
                <h3 className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--m-bright)' }}>
                  GitHub Repository:
                </h3>
                <ul className="space-y-1.5 pl-0.5">
                  <li className="flex items-start gap-2.5"><MBullet /><span>Provide a public GitHub repository containing the game&apos;s source code and project files.</span></li>
                  <li className="flex items-start gap-2.5"><MBullet /><span>The source code and project files must correspond to the submitted Windows build.</span></li>
                  <li className="flex items-start gap-2.5"><MBullet /><span>The organising team may inspect the repository and request verification that the submitted build was produced from the provided source code.</span></li>
                </ul>
              </div>

              <div className="space-y-1">
                <h3 className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: 'var(--m-bright)' }}>
                  Submission Links:
                </h3>
                <ul className="space-y-1.5 pl-0.5">
                  <li className="flex items-start gap-2.5"><MBullet /><span>Submit both the itch.io game page link and the public GitHub repository link.</span></li>
                </ul>
              </div>
            </div>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-5 mobile-fade-in">
        <section className="space-y-3">
          <MSectionHeading>EVALUATION CRITERIA</MSectionHeading>
          <p className="text-[13.5px] text-zinc-300 leading-[1.55]">
            Each game will be evaluated based on the following five criteria:
          </p>
          <ol className="space-y-2.5 text-[13px] text-zinc-200/95 leading-[1.5]">
            {GAME_DESIGN_CRITERIA.map((item, idx) => (
              <li
                key={item.title}
                className="rounded-xl bg-white/[0.025] border border-white/[0.08] px-3.5 py-3 flex items-start gap-3"
              >
                <span className="font-bold text-xs tabular-nums mt-0.5 shrink-0" style={{ color: 'var(--m-bright)' }}>
                  0{idx + 1}
                </span>
                <div>
                  <div className="font-semibold text-white text-[13px] mb-0.5">{item.title}</div>
                  <p className="text-zinc-300/90 text-[12.5px] leading-[1.5] text-left">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="pt-2 border-t border-white/[0.08] space-y-2">
          <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
            <li className="flex items-start gap-2.5"><MBullet /><span>Participants must ensure that their submitted game is complete and fully playable.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>The submitted game must be the original work of the participating individual or team.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>The GitHub repository must be publicly accessible, and the game must be available to download and play without requiring additional development tools.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>Failure to comply with the submission requirements, or the use of non-original content beyond permitted third-party assets and platform-provided templates, may result in disqualification.</span></li>
          </ul>
        </section>
      </div>
    );
  }

  if (compId === 'aspect') {
    const isInter = aspectDivision === 'inter';
    const rules = isInter ? VALORANT_INTER_RULES : COD4_INTRA_RULES;
    return (
      <div className="space-y-4 mobile-fade-in">
        <div className="border-b border-white/[0.09] pb-2 flex items-center justify-between gap-2">
          <h2 className="text-[12.5px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--m-bright)' }}>
            {isInter ? 'Valorant (Inter-School)' : 'Call of Duty 4 (Intra-School LAN)'}
          </h2>
          {!isInter && (
            <span className="text-[9.5px] font-semibold uppercase tracking-widest text-zinc-400 shrink-0">
              DHARMARAJA COLLEGE
            </span>
          )}
        </div>
        <ul className="space-y-2.5 text-[13.5px] text-zinc-200/95 leading-[1.58] text-left">
          {rules.map((r) => (
            <li key={r} className="flex items-start gap-2.5"><MBullet /><span>{r}</span></li>
          ))}
        </ul>
      </div>
    );
  }

  if (compId === 'odyssey') {
    return (
      <div className="space-y-5 mobile-fade-in">
        <section className="space-y-2.5">
          <MSectionHeading>ELIGIBILITY</MSectionHeading>
          <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
            <li className="flex items-start gap-2.5"><MBullet /><span>The competition is open to inter-school teams from Grades 10–13.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>Each team may consist of a maximum of four participants.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>All registered participants must meet the competition’s eligibility requirements.</span></li>
          </ul>
        </section>

        <section className="space-y-2.5">
          <MSectionHeading>STRUCTURE</MSectionHeading>
          <p className="text-[13.5px] text-zinc-200/90 leading-[1.55] text-justify">
            The competition begins with online screening and assessment rounds, comprising a timed multiple-choice general IT knowledge quiz alongside an advanced technical, computational, and history of computing assessment, before progressing to a live stage quiz finale hosted during the ICT Day (SYNC&apos;26) event.
          </p>
          <ol className="space-y-1.5 pt-1 text-[13.5px] text-zinc-100">
            {ODYSSEY_TOPICS.map((topic, idx) => (
              <li key={topic} className="flex items-center gap-2.5">
                <span className="font-semibold text-white text-[13.5px] tabular-nums">{idx + 1}.</span>
                <span>{topic}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-2.5">
          <MSectionHeading>SCORING &amp; COMPETITION RULES</MSectionHeading>
          <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
            <li className="flex items-start gap-2.5"><MBullet /><span>Points will be awarded for each correct response.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>The exact points awarded for correct answers will be communicated to participants before the relevant round commences.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>In the event of a tie during online qualifiers, completion speed and accuracy metrics will determine final placement.</span></li>
          </ul>
        </section>
      </div>
    );
  }

  if (compId === 'web-design') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>1. PARTICIPATION</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>This is an open individual competition for students in Grades 6 through 13.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants must register before the specified deadline.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Each participant may submit only one independently developed project.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Plagiarism, copying code and unauthorised assistance are strictly prohibited and will result in disqualification.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>2. THEME</MSectionHeading>
            <p className="text-[13.5px] text-zinc-200/95 leading-[1.55] text-justify">
              Competitors must design and develop a web page for <strong className="text-white">NEO</strong>, a technology-focused company. Submissions should adopt one of the following formats:
            </p>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>A company portfolio.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>A dedicated product showcase.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Another relevant concept at the participant&apos;s discretion based on the company.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>3. FINAL DELIVERABLES</MSectionHeading>
            <p className="text-[13.5px] text-zinc-200/95 leading-[1.55]">Participants must submit either:</p>
            <ol className="list-decimal list-inside space-y-1.5 text-[13.5px] text-zinc-200/95 leading-[1.55] pl-0.5">
              <li>A complete set of source files, including HTML, CSS, JavaScript and any other files required to run the project; or</li>
              <li>A GitHub repository link containing the complete source code and project files.</li>
            </ol>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left pt-1">
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants must ensure that the core concept, information architecture, and structural design of their website remain their own original work. While artificial intelligence may assist in the development workflow, over-reliance on AI to generate the underlying site architecture or primary content risks disqualification; competitors are strongly advised to keep their design and implementation as authentic and self-directed as possible.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>If online hosting is utilised, participants must provide both a GitHub repository link and a live website link. Paid domains and paid hosting services are not required.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All submitted websites and prototypes must remain fully accessible and functional at the time of evaluation. Late submissions will not be accepted, and modifications made after the submission deadline will be disregarded.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>The submitted source code or repository must correspond to the version presented for evaluation.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4 mobile-fade-in">
        <section className="space-y-3">
          <MSectionHeading>4. EVALUATION CRITERIA</MSectionHeading>
          <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#080c14]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/90 bg-[#0b111d] text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--m-bright)' }}>
                  <th className="py-2.5 px-3.5">Evaluation Criteria</th>
                  <th className="py-2.5 px-3.5 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-[13px] text-slate-200">
                {[
                  ['Originality and Idea', '20%'],
                  ['UI Aesthetics & Visual Polish', '20%'],
                  ['User Experience & Logic', '20%'],
                  ['Responsiveness & Layout Architecture', '20%'],
                  ['Code Structure / Prototype Functionality', '20%'],
                ].map(([label, weight]) => (
                  <tr key={label}>
                    <td className="py-2.5 px-3.5 leading-snug">{label}</td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums font-semibold text-sky-300">
                      {weight}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-cyan-500/30 bg-cyan-950/20 text-[13px] font-bold text-white">
                  <td className="py-2.5 px-3.5 uppercase tracking-wider">Total</td>
                  <td className="py-2.5 px-3.5 text-right tabular-nums" style={{ color: 'var(--m-bright)' }}>
                    100%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (compId === 'algorithm') {
    if (pageIdx === 0) {
      return (
        <div className="space-y-5 mobile-fade-in">
          <section className="space-y-2.5">
            <MSectionHeading>1. PARTICIPATION</MSectionHeading>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>The competition is open to students in Grades 6–13 of Dharmaraja College and other participating schools.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participation is strictly individual. Team entries will not be permitted.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All participants must complete the registration process before the announced deadline. Registration details will be used to determine the final competition arrangements and communication groups.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants are expected to submit entirely original work. Plagiarism, sharing solutions or reproducing another participant&apos;s code will result in immediate disqualification.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Unauthorised collaboration, communication or external assistance during the competition is strictly prohibited.</span></li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <MSectionHeading>2. COMPETITION FORMAT</MSectionHeading>
            <p className="text-[13.5px] text-zinc-200/95 leading-[1.55] text-justify">
              <strong className="text-white">Objective:</strong> Solve a series of algorithmic challenges, optimising for computational efficiency, time complexity and memory management.
            </p>
            <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
              <li className="flex items-start gap-2.5"><MBullet /><span>The competition will be conducted online through the <strong className="text-white">HackerRank</strong> platform and will consist of a single competitive round.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>The number of algorithmic problems, their respective point allocations and the final competition structure will be determined based on the total number of registered participants. The confirmed format will be communicated following the conclusion of registration.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Participants may submit solutions in <strong className="text-white">C++, Python, Java or JavaScript</strong>.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>Multiple submissions are permitted for each problem, allowing participants to refine their solutions throughout the competition.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>The competition will use hidden test cases to evaluate submitted solutions. Hidden test cases and their expected outputs will not be disclosed during the competition.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>All submissions must comply with the platform&apos;s configured time and memory limits.</span></li>
              <li className="flex items-start gap-2.5"><MBullet /><span>The final competition date, starting time, HackerRank access link and relevant instructions will be communicated through the official <strong className="text-white">SYNC’26 WhatsApp group</strong>. Registered participants will be added to the group following the completion of registration.</span></li>
            </ul>
          </section>
        </div>
      );
    }

    return (
      <div className="space-y-4 mobile-fade-in">
        <section className="space-y-2.5">
          <MSectionHeading>3. SCORING AND SUBMISSIONS</MSectionHeading>
          <ul className="space-y-2 text-[13.5px] text-zinc-200/95 leading-[1.55] text-left">
            <li className="flex items-start gap-2.5"><MBullet /><span>Marks will be awarded based on the number of test cases or subtasks successfully passed, where partial scoring is supported.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>Where multiple submissions are made for the same problem, only the highest-scoring submission will be considered for the final score. No marks will be deducted for incorrect submissions.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>Final rankings will be determined by each participant&apos;s cumulative score across all problems. In the event of a tie, the participant who first achieves the corresponding final score will receive the higher ranking. The HackerRank submission timestamps will be used to determine this order.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>All solutions must be submitted directly through the HackerRank platform before the official competition deadline. Submissions made after the platform closes will not be considered. No separate submission through the official SYNC’26 website is required.</span></li>
            <li className="flex items-start gap-2.5"><MBullet /><span>The organising team may review suspiciously similar submissions and investigate potential plagiarism or unauthorised collaboration. Participants must not attempt to access hidden test cases, exploit the judging platform or interfere with the competition environment. All scoring, evaluation and ranking decisions made by the judging panel shall be final.</span></li>
          </ul>
        </section>
      </div>
    );
  }

  if (pageIdx === 0) {
    return (
      <div className="space-y-3.5 mobile-fade-in">
        <p className="text-[13.5px] text-white/85 leading-[1.6] text-justify">
          IoT Innovation is a premier innovation competition focused entirely on the Internet of Things (IoT). The competition operates on an open-theme basis, providing participants with the creative freedom to address any issue across any industry, provided the core solution is strictly IoT-based. All participants must strictly adhere to the following guidelines regarding project scope, deliverables, originality and intellectual property.
        </p>

        <div className="space-y-3">
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.09] p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/15 border border-[#36e8d0]/30 flex items-center justify-center text-[#36e8d0] shrink-0 mt-0.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-white">Open Theme</h3>
              <p className="text-[12.5px] text-white/75 leading-[1.55] mt-0.5 text-left">
                Participants are free to identify and solve a problem in any sector (e.g., agriculture, healthcare, smart homes, industrial automation). There are no restrictions on the chosen field.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.09] p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/15 border border-[#36e8d0]/30 flex items-center justify-center text-[#36e8d0] shrink-0 mt-0.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-[14px] font-semibold text-white">Mandatory IoT Requirement</h3>
              <p className="text-[12.5px] text-white/75 leading-[1.55] mt-0.5 text-left">
                The innovation must be fundamentally based on IoT technology. This can be hardware-focused, software-focused or a hybrid of both.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 mobile-fade-in">
      <MSectionHeading>Required Submissions</MSectionHeading>
      <p className="text-[13.5px] text-white/80 leading-[1.55]">
        Each participating individual or team must submit{' '}
        <strong className="text-white font-semibold">two primary deliverables</strong> inside a single shared folder for evaluation:
      </p>

      <div className="space-y-3">
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.09] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[13.5px] font-bold text-white leading-tight">Presentation Video</h3>
              <span className="text-[11px] font-semibold text-[#36e8d0]">Max 10 Minutes</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#36e8d0]">
              <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
          <p className="text-[12.5px] text-white/75 leading-[1.5]">
            A formal video pitch where the primary innovator presents the solution end-to-end:
          </p>
          <ul className="space-y-1.5 text-[12.5px] text-white/80 text-left">
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Concise introduction outlining the core issue at hand.</span></li>
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Comprehensive walkthrough of the proposed IoT architecture.</span></li>
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Live or practical demonstration in real-world scenarios.</span></li>
          </ul>
          <div className="px-3 py-2 rounded-xl bg-amber-400/10 border border-amber-400/25 flex items-center gap-2">
            <svg className="w-4 h-4 text-amber-300 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <p className="text-[11px] text-amber-200/90 leading-snug">
              Strictly 10 minutes max. Overtime submissions incur point deductions.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.09] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[13.5px] font-bold text-white leading-tight">Project Document</h3>
              <span className="text-[11px] font-semibold text-[#36e8d0]">“Product CV”</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[#36e8d0]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
          </div>
          <p className="text-[12.5px] text-white/75 leading-[1.5]">
            A comprehensive technical specification detailing the engineering lifecycle:
          </p>
          <ul className="space-y-1.5 text-[12.5px] text-white/80 text-left">
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Core mechanisms, technical architecture, and system data flow.</span></li>
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Sensors, microcontrollers, protocols, and software frameworks utilized.</span></li>
            <li className="flex items-start gap-2"><span className="text-[#36e8d0]">•</span><span>Circuit schematics, benchmarks, and supporting validation data.</span></li>
          </ul>
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
            <span className="text-[11px] text-white/60">Recommended Format</span>
            <span className="text-[11px] font-semibold text-[#5ef2de]">PDF • Max 15 Pages</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#12c9b1]/[0.07] border border-[#36e8d0]/25 px-3.5 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#12c9b1]/20 border border-[#36e8d0]/35 flex items-center justify-center text-[#36e8d0] shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
            </svg>
          </div>
          <p className="text-[12.5px] text-white/85 leading-snug text-left">
            Share a single <strong className="text-white font-semibold">Google Drive folder link</strong> containing both files with <span className="text-[#36e8d0] font-semibold">public access enabled</span>. Private links cannot be evaluated.
          </p>
        </div>
      </div>
    </div>
  );
}
