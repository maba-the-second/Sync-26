import React from 'react';
import type { PortalNavTheme } from '../../components/PortalNavControls';

export type HubCompetitionId =
  | 'graphic-design'
  | 'logo-design'
  | 'video-editing'
  | 'algorithm';

export const HUB_NAV_THEMES: Record<HubCompetitionId, PortalNavTheme> = {
  'graphic-design': {
    light: '#FDBA74',
    bright: '#FB923C',
    mid: '#EA580C',
    deep: '#9A3412',
    rgb: '251, 146, 60',
    rgbDeep: '234, 88, 12',
  },
  'logo-design': {
    light: '#C7D2FE',
    bright: '#818CF8',
    mid: '#5D55F6',
    deep: '#3730A3',
    rgb: '129, 140, 248',
    rgbDeep: '93, 85, 246',
  },
  'video-editing': {
    light: '#F0ABFC',
    bright: '#D946EF',
    mid: '#9836F0',
    deep: '#6B21A8',
    rgb: '217, 70, 239',
    rgbDeep: '152, 54, 240',
  },
  algorithm: {
    light: '#A5F3FC',
    bright: '#22D3EE',
    mid: '#0D9488',
    deep: '#115E59',
    rgb: '34, 211, 238',
    rgbDeep: '13, 148, 136',
  },
};

export interface ThemePalette {
  deep: string;
  bright: string;
  mid: string;
  dark: string;
  glowRgba: string;
  borderRgba: string;
}

export interface HubCompetition {
  id: HubCompetitionId;
  shortName: string;
  title: string;
  entryType: string;
  isTeamAllowed: boolean;
  maxMembers: number;
  hideStepPills?: boolean;
  theme: ThemePalette;
  stepsCount: number;
}

export const HUB_COMPETITIONS: Record<HubCompetitionId, HubCompetition> = {
  'graphic-design': {
    id: 'graphic-design',
    shortName: 'GRAPHIC DESIGN',
    title: 'GRAPHIC DESIGN',
    entryType: 'INDIVIDUAL ENTRY',
    isTeamAllowed: false,
    maxMembers: 1,
    stepsCount: 3,
    theme: {
      deep: '#9A3412',
      bright: '#FB923C',
      mid: '#C2410C',
      dark: '#431407',
      glowRgba: 'rgba(251, 146, 60, 0.30)',
      borderRgba: 'rgba(251, 146, 60, 0.48)',
    },
  },
  'logo-design': {
    id: 'logo-design',
    shortName: 'LOGO DESIGN',
    title: 'LOGO DESIGN',
    entryType: 'INDIVIDUAL ENTRY',
    isTeamAllowed: false,
    maxMembers: 1,
    stepsCount: 3,
    theme: {
      deep: '#3730A3',
      bright: '#818CF8',
      mid: '#4F46E5',
      dark: '#1E1B4B',
      glowRgba: 'rgba(129, 140, 248, 0.30)',
      borderRgba: 'rgba(129, 140, 248, 0.48)',
    },
  },
  'video-editing': {
    id: 'video-editing',
    shortName: 'VIDEO EDITING',
    title: 'VIDEO EDITING',
    entryType: 'INDIVIDUAL ENTRY',
    isTeamAllowed: false,
    maxMembers: 1,
    stepsCount: 3,
    theme: {
      deep: '#6B21A8',
      bright: '#D946EF',
      mid: '#9333EA',
      dark: '#3B0764',
      glowRgba: 'rgba(217, 70, 239, 0.30)',
      borderRgba: 'rgba(217, 70, 239, 0.48)',
    },
  },
  algorithm: Object.freeze({
    id: 'algorithm' as const,
    shortName: 'ALGORITHM',
    title: 'ALGORITHM',
    entryType: 'INDIVIDUAL ENTRY',
    isTeamAllowed: false,
    maxMembers: 1,
    hideStepPills: true,
    stepsCount: 1,
    theme: {
      deep: '#115E59',
      bright: '#22D3EE',
      mid: '#0D9488',
      dark: '#042F2E',
      glowRgba: 'rgba(34, 211, 238, 0.30)',
      borderRgba: 'rgba(34, 211, 238, 0.48)',
    },
  }),
};

const BulletDot = () => (
  <span
    className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
    style={{ background: 'var(--c-bright)' }}
  />
);

const SmallBulletDot = () => (
  <span
    className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
    style={{ background: 'var(--c-bright)' }}
  />
);

export const FocusGradientBox = ({
  active,
  radiusClass = 'rounded-xl',
  children,
  className = '',
}: {
  active: boolean;
  radiusClass?: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={`${radiusClass} p-[1.5px] transition-all duration-300 ${
      active ? 'input-focus-gradient-border' : 'input-idle-border'
    } ${className}`}
  >
    {children}
  </div>
);

export function renderStepContent(compId: HubCompetitionId, stepIdx: number) {
  if (compId === 'graphic-design') {
    if (stepIdx === 0) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3.5">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                1. DESIGN CATEGORIES
              </h2>
            </div>
            <p className="text-sm text-zinc-300">Participants may choose one of the following design challenges:</p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border"
                    style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}
                  >
                    A
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Villain-Led Movie Teaser Poster</span>
                </div>
                <p className="text-xs sm:text-[13.5px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Create a cinematic teaser poster centred on the primary antagonist of an upcoming fictional film. The design should establish the villain&apos;s identity, evoke the film&apos;s atmosphere and create intrigue among potential audiences.
                </p>
                <div className="pt-1 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-zinc-200">
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>High-resolution, print-ready poster in PDF format.</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Digital-viewing version in JPG or PNG format (RGB).</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>All visual elements must be composed into a single final poster design.</span></li>
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border"
                    style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}
                  >
                    B
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Social Media Poster – NEO</span>
                </div>
                <p className="text-xs sm:text-[13.5px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Design an engaging promotional social media poster for NEO, a next-generation fitness wearable. The design should communicate the product&apos;s identity, highlight its appeal and capture the attention of its intended target audience.
                </p>
                <div className="pt-1 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-zinc-200">
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Digital poster in 1080 × 1350 px (4:5 aspect ratio).</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Final export in PNG or JPG format (RGB).</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>The design must be optimised for social media viewing.</span></li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                2. PARTICIPATION REQUIREMENTS
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>Students from Grades 6–13 of Dharmaraja College and other schools are eligible to participate.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participation is strictly individual. Team submissions are not permitted.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Multiple participants from the same school are welcome.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>All participants must complete the official registration process before the specified deadline.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Each participant may submit only one entry.</span></li>
            </ul>
          </section>
        </div>
      );
    }
    if (stepIdx === 1) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                3. DESIGN GUIDELINES
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>All designs must be created digitally using professional graphic design software such as Adobe Photoshop, Adobe Illustrator, Figma or equivalent applications.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participants must select one of the two design categories and create their poster according to its respective requirements.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Designs must be original. Plagiarism, copied artwork or the unauthorised use of existing poster templates will result in disqualification.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participants may use photographs, illustrations, textures and other visual assets, provided they have the appropriate rights to use them.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>AI-generated assets are permitted only as minor supporting elements, never as a complete poster. If AI is used in assets only, participants must submit a disclosure note explaining its role and providing the prompts used. Entries flagged during judging may be checked by SynthID and disqualified if they do not meet originality rules.</span></li>
            </ul>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                4. SUBMISSION GUIDELINES
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>Export the final poster in the required formats specified under the selected design category and the editorial document such as PSDs and the assets in a subfolder.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Include all required submission files in a single <strong className="text-white">.RAR</strong> archive.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Name the archive using the format: <code className="px-2 py-0.5 rounded bg-white/10 text-xs font-mono text-white">GraphicDesign_SchoolName_YourName.rar</code> (Example: <code className="text-xs font-mono text-zinc-300">GraphicDesign_DharmarajaCollege_YourName.rar</code>).</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Upload the archive to Google Drive and ensure that its sharing permissions are set to <strong className="text-white">Anyone with the link – Viewer</strong>.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Submit the Google Drive sharing link through the official SYNC website: <strong className="text-white">sync.dharmaraja.lk</strong>.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Submissions received after the official deadline will not be considered.</span></li>
            </ul>
          </section>
        </div>
      );
    }
    return (
      <div className="space-y-6 animate-apple-view">
        <section className="space-y-3.5">
          <div className="border-b border-white/[0.08] pb-2">
            <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
              5. EVALUATION CRITERIA
            </h2>
          </div>
          <p className="text-sm sm:text-[14.5px] text-zinc-300 leading-relaxed">
            All entries will be evaluated based on the following five common criteria:
          </p>
          <ol className="space-y-2.5 text-sm sm:text-[14px] text-zinc-200/95 leading-relaxed">
            {[
              'Visual Composition & Layout',
              'Typography & Information Hierarchy',
              'Creativity & Originality',
              'Theme Alignment & Communication',
              'Theme, Atmosphere & Feel',
            ].map((title, idx) => (
              <li
                key={title}
                className="criteria-card rounded-xl px-4 py-3.5 flex items-center gap-3"
              >
                <span
                  className="font-display font-bold text-xs shrink-0"
                  style={{ color: 'var(--c-bright)' }}
                >
                  0{idx + 1}
                </span>
                <div className="font-semibold text-white text-xs sm:text-[13.5px]">
                  {title}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    );
  }

  if (compId === 'logo-design') {
    if (stepIdx === 0) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3.5">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                1. DESIGN CATEGORIES
              </h2>
            </div>
            <p className="text-sm text-zinc-300">Participants may choose one of the following design challenges:</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}>A</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Spice Lane – Brand Reimagining</span>
                </div>
                <p className="text-xs sm:text-[13.5px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Rebrand Spice Lane, an established culinary brand seeking to expand its presence in modern global markets.
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}>B</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">Orbitly – Startup Logo Design</span>
                </div>
                <p className="text-xs sm:text-[13.5px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Develop a distinctive brand identity for Orbitly, a technology startup specialising in automated cloud workflow management.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                2. PARTICIPATION REQUIREMENTS
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>Students from Grades 6–13 of Dharmaraja College and other schools are eligible to participate.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participation is strictly individual. Team submissions are not permitted.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Multiple participants from the same school are welcome.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>All participants must complete the official registration process before the specified deadline.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Each participant may submit only one entry.</span></li>
            </ul>
          </section>
        </div>
      );
    }
    if (stepIdx === 1) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                3. DESIGN GUIDELINES
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>All logos must be created digitally using professional design software such as Adobe Illustrator, Adobe Photoshop, Figma or equivalent applications.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Each submission must include both full-colour and monochrome versions of the logo.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Designs must be scalable and adaptable to different applications, ranging from small digital icons to large-format prints.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>All submissions must be entirely original. Plagiarism, AI usage, copied designs or the use of pre-made logo templates will result in disqualification.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Each submission must include a brief design statement explaining the concept, inspiration and creative direction behind the logo.</span></li>
            </ul>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                4. SUBMISSION GUIDELINES
              </h2>
            </div>
            <p className="text-sm text-zinc-300">Export and submit the following files:</p>
            <ol className="space-y-1.5 text-sm text-zinc-200 pl-1">
              <li><strong className="text-white">1.</strong> Editable vector master file (<code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.AI</code> or <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.SVG</code>).</li>
              <li><strong className="text-white">2.</strong> Logo presentation board (<code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.PDF</code>).</li>
              <li><strong className="text-white">3.</strong> Full-colour logo preview (<code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.PNG</code>).</li>
              <li><strong className="text-white">4.</strong> Monochrome logo preview (<code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.PNG</code>).</li>
            </ol>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed pt-2">
              <li className="flex items-start gap-3"><BulletDot /><span>Compress all required submission files into a single <strong className="text-white">.RAR</strong> archive named <code className="px-2 py-0.5 rounded bg-white/10 text-xs font-mono text-white">Logo_SchoolName_YourName.rar</code> (Example: <code className="text-xs font-mono text-zinc-300">Logo_DharmarajaCollege_YourName.rar</code>).</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Upload the archive to Google Drive and ensure sharing permissions are set to <strong className="text-white">Anyone with the link – Viewer</strong>.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Submit the Google Drive sharing link through <strong className="text-white">sync.dharmaraja.lk</strong> before the official deadline.</span></li>
            </ul>
          </section>
        </div>
      );
    }
    return (
      <div className="space-y-6 animate-apple-view">
        <section className="space-y-3.5">
          <div className="border-b border-white/[0.08] pb-2">
            <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
              5. EVALUATION CRITERIA
            </h2>
          </div>
          <p className="text-sm text-zinc-300">All entries will be assessed according to the following five criteria:</p>
          <div className="rounded-2xl futuristic-table-card overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
              <span className="text-xs font-bold uppercase tracking-wider text-white">Brand Identity Assessment Matrix</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">100 POINTS</span>
            </div>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <th className="px-4 py-3">Evaluation Criteria</th>
                  <th className="px-4 py-3 text-right">Weight</th>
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
                  <tr key={label as string} className="futuristic-row">
                    <td className="px-4 py-3">
                      <div className="font-medium">{label}</div>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--c-deep), var(--c-bright))' }} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right"><span className="weight-pill px-2.5 py-1 rounded-lg text-xs font-bold">{pct}%</span></td>
                  </tr>
                ))}
                <tr className="bg-white/[0.05] font-bold text-white">
                  <td className="px-4 py-3 text-xs uppercase tracking-wider">Total Score</td>
                  <td className="px-4 py-3 text-right font-extrabold" style={{ color: 'var(--c-bright)' }}>100%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (compId === 'video-editing') {
    if (stepIdx === 0) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                1. ELIGIBILITY &amp; GENERAL GUIDELINES
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Participation:</strong> Open to individual editors only. Team submissions are not permitted. Only one submission per participant is permitted.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participants must choose either prompt A or prompt B from the official competition prompts.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Software:</strong> Any non-linear editing (NLE) software is permitted, including Adobe Premiere Pro, DaVinci Resolve, After Effects, Final Cut Pro and CapCut Desktop.</span></li>
            </ul>
          </section>

          <section className="space-y-3.5">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                COMPETITION PROMPTS
              </h2>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}>A</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">BrightLoop Product Intro Video</span>
                </div>
                <p className="text-xs sm:text-[13px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Edit a dynamic 30-to-60-second product introduction video for &quot;BrightLoop&quot;, a smart lighting solution.
                </p>
                <div className="pt-1 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-zinc-200">
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Final MP4 export (1080p, 16:9 landscape, 1920 × 1080).</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Project-file archive link containing the native project, source assets and supporting verification files.</span></li>
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 border" style={{ borderColor: 'var(--c-bright)', color: 'var(--c-bright)', background: 'rgba(255,255,255,0.04)' }}>B</span>
                  <span className="text-xs font-bold uppercase tracking-wider text-white">NEO Fitness Wristband Teaser Video</span>
                </div>
                <p className="text-xs sm:text-[13px] text-zinc-200/95 leading-relaxed">
                  <strong className="text-white">Objective:</strong> Create a 30–60-second high-energy video promoting the upcoming launch of the NEO Fitness Wristband. Participants have creative freedom in storytelling, visual direction, editing style, music, transitions and promotional approach.
                </p>
                <div className="pt-1 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Deliverables:</div>
                  <ul className="space-y-1 text-xs sm:text-[13px] text-zinc-200">
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Final MP4 export (9:16 vertical aspect ratio, 1080 × 1920, H.264).</span></li>
                    <li className="flex items-start gap-2"><SmallBulletDot /><span>Project-file archive link containing the native project, source assets and supporting verification files.</span></li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                SOURCE MATERIAL &amp; AI POLICY
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>No raw footage or assets will be provided.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participants may use non-copyrighted or royalty-free stock footage, self-shot clips and AI-generated video/audio clips.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Full AI-automated editing tools, including AI auto-cutters, one-click templates and prompts that generate the entire finished video, are strictly prohibited.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>AI-generated narration or other AI-generated audio elements must be disclosed where applicable.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>Participants must ensure all third-party assets are legally usable. Any AI-generated assets must include the prompts used, which clips they appear in, and how they are used.</span></li>
            </ul>
          </section>
        </div>
      );
    }
    if (stepIdx === 1) {
      return (
        <div className="space-y-6 animate-apple-view">
          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                2. TECHNICAL &amp; SUBMISSION SPECIFICATIONS
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Resolution &amp; Format:</strong> 1080p • <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.MP4</code> (H.264 codec).</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Final Video File Size:</strong> Must be below 1 GB.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Total Source Assets and Supporting Files:</strong> Must be below 2 GB.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">File Naming Convention:</strong> <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded text-white">ParticipantName_OptionA/B_SchoolName.mp4</code></span></li>
              <li className="flex items-start gap-3"><BulletDot /><span><strong className="text-white">Content Restrictions:</strong> Explicit, offensive or inappropriate content is prohibited.</span></li>
            </ul>
          </section>

          <section className="space-y-3">
            <div className="border-b border-white/[0.08] pb-2">
              <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
                PROJECT FILE VERIFICATION &amp; DISQUALIFICATION
              </h2>
            </div>
            <p className="text-sm text-zinc-300">Participants must submit a project-file archive link containing:</p>
            <ul className="space-y-1.5 text-sm text-zinc-200/95 leading-relaxed">
              <li className="flex items-start gap-3"><BulletDot /><span>The native editing project file, such as <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.prproj</code>, <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.drp</code> or <code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 rounded">.aep</code>.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>3 Screenshots of the editing timeline.</span></li>
              <li className="flex items-start gap-3"><BulletDot /><span>All source assets used in the final video (uploaded to Drive and submitted with the final video).</span></li>
            </ul>
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3.5 text-xs sm:text-[13px] text-zinc-300 space-y-1">
              <div>• Videos falling outside the specified rules and limits for their chosen option will receive a point deduction.</div>
              <div>• Any entry found using unauthorised copyrighted assets, missing required project verification files or fully automated AI edits will be disqualified. The judges&apos; decision is final.</div>
            </div>
          </section>
        </div>
      );
    }
    return (
      <div className="space-y-6 animate-apple-view">
        <section className="space-y-3.5">
          <div className="border-b border-white/[0.08] pb-2">
            <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
              3. SCORING RUBRIC (100 POINTS)
            </h2>
          </div>
          <p className="text-sm text-zinc-300">All entries will be assessed according to the following common rubric:</p>

          <div className="rounded-2xl futuristic-table-card overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
              <span className="text-xs font-bold uppercase tracking-wider text-white">Video Editing Assessment Matrix</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">100 POINTS</span>
            </div>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <th className="px-4 py-3">Evaluation Criteria</th>
                  <th className="px-4 py-3 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-zinc-200">
                {[
                  ['Visual Impact & Energy', 35],
                  ['Audio-Visual Syncing', 25],
                  ['Visual Transitions & Colour Grading', 20],
                  ['Brand Messaging Clarity', 20],
                ].map(([label, pct]) => (
                  <tr key={label as string} className="futuristic-row">
                    <td className="px-4 py-3">
                      <div className="font-medium">{label}</div>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--c-deep), var(--c-bright))' }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="weight-pill px-2.5 py-1 rounded-lg text-xs font-bold">{pct}%</span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-white/[0.05] font-bold text-white">
                  <td className="px-4 py-3 text-xs uppercase tracking-wider">Total Score</td>
                  <td className="px-4 py-3 text-right font-extrabold" style={{ color: 'var(--c-bright)' }}>100%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-apple-view">
      <section className="space-y-3">
        <div className="border-b border-white/[0.08] pb-2">
          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
            1. PARTICIPATION
          </h2>
        </div>
        <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
          <li className="flex items-start gap-3"><BulletDot /><span>The competition is open to students in Grades 6–13 of Dharmaraja College and other participating schools.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Participation is strictly individual. Team entries will not be permitted.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>All participants must complete the registration process before the announced deadline. Registration details will be used to determine the final competition arrangements and communication groups.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Participants are expected to submit entirely original work. Plagiarism, sharing solutions or reproducing another participant&apos;s code will result in immediate disqualification.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Unauthorised collaboration, communication or external assistance during the competition is strictly prohibited.</span></li>
        </ul>
      </section>

      <section className="space-y-3">
        <div className="border-b border-white/[0.08] pb-2">
          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
            2. COMPETITION FORMAT
          </h2>
        </div>
        <p className="text-sm text-zinc-200/95 leading-relaxed">
          <strong className="text-white">Objective:</strong> Solve a series of algorithmic challenges, optimising for computational efficiency, time complexity and memory management.
        </p>
        <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
          <li className="flex items-start gap-3"><BulletDot /><span>The competition will be conducted online through the <strong className="text-white">HackerRank</strong> platform and will consist of a single competitive round.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>The number of algorithmic problems, their respective point allocations and the final competition structure will be determined based on the total number of registered participants. The confirmed format will be communicated following the conclusion of registration.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Participants may submit solutions in <strong className="text-white">C++, Python, Java or JavaScript</strong>.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Multiple submissions are permitted for each problem, allowing participants to refine their solutions throughout the competition.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>The competition will use hidden test cases to evaluate submitted solutions. Hidden test cases and their expected outputs will not be disclosed during the competition.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>All submissions must comply with the platform&apos;s configured time and memory limits.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>The final competition date, starting time, HackerRank access link and relevant instructions will be communicated through the official <strong className="text-white">SYNC’26 WhatsApp group</strong>. Registered participants will be added to the group following the completion of registration.</span></li>
        </ul>
      </section>

      <section className="space-y-3">
        <div className="border-b border-white/[0.08] pb-2">
          <h2 className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.12em]" style={{ color: 'var(--c-bright)' }}>
            3. SCORING AND SUBMISSIONS
          </h2>
        </div>
        <ul className="space-y-2 text-sm text-zinc-200/95 leading-relaxed">
          <li className="flex items-start gap-3"><BulletDot /><span>Marks will be awarded based on the number of test cases or subtasks successfully passed, where partial scoring is supported.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Where multiple submissions are made for the same problem, only the highest-scoring submission will be considered for the final score. No marks will be deducted for incorrect submissions.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>Final rankings will be determined by each participant&apos;s cumulative score across all problems. In the event of a tie, the participant who first achieves the corresponding final score will receive the higher ranking. The HackerRank submission timestamps will be used to determine this order.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>All solutions must be submitted directly through the HackerRank platform before the official competition deadline. Submissions made after the platform closes will not be considered. No separate submission through the official SYNC’26 website is required.</span></li>
          <li className="flex items-start gap-3"><BulletDot /><span>The organising team may review suspiciously similar submissions and investigate potential plagiarism or unauthorised collaboration. Participants must not attempt to access hidden test cases, exploit the judging platform or interfere with the competition environment. All scoring, evaluation and ranking decisions made by the judging panel shall be final.</span></li>
        </ul>
      </section>
    </div>
  );
}
