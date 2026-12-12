import type { SyncEventId } from '../../components/EventCardsGrid';
import type { PortalNavTheme } from '../../components/PortalNavControls';

export interface MobileThemeConfig {
  id: SyncEventId;
  title: string;
  subtitle?: string;
  idPrefix: string;
  bright: string;
  mid: string;
  deep: string;
  light: string;
  rgb: string;
  rgbDeep: string;
  btnGradient: string;
  navTheme: PortalNavTheme;
  isTeamAllowed: boolean;
  maxMembers: number;
  confirmationHeadline: string;
  rulesPagesCount: number;
}

export const MOBILE_THEMES: Record<SyncEventId, MobileThemeConfig> = {
  'graphic-design': {
    id: 'graphic-design',
    title: 'GRAPHIC DESIGN',
    idPrefix: 'SYNC26-GRAP',
    bright: '#FB923C',
    mid: '#EA580C',
    deep: '#9A3412',
    light: '#FDBA74',
    rgb: '251, 146, 60',
    rgbDeep: '234, 88, 12',
    btnGradient: 'linear-gradient(135deg, #FB923C 0%, #9A3412 58%, #431407 100%)',
    navTheme: {
      light: '#FDBA74',
      bright: '#FB923C',
      mid: '#EA580C',
      deep: '#9A3412',
      rgb: '251, 146, 60',
      rgbDeep: '234, 88, 12',
    },
    isTeamAllowed: false,
    maxMembers: 1,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 3,
  },
  'logo-design': {
    id: 'logo-design',
    title: 'LOGO DESIGN',
    idPrefix: 'SYNC26-LOGO',
    bright: '#818CF8',
    mid: '#5D55F6',
    deep: '#3730A3',
    light: '#C7D2FE',
    rgb: '129, 140, 248',
    rgbDeep: '93, 85, 246',
    btnGradient: 'linear-gradient(135deg, #818CF8 0%, #3730A3 58%, #1E1B4B 100%)',
    navTheme: {
      light: '#C7D2FE',
      bright: '#818CF8',
      mid: '#5D55F6',
      deep: '#3730A3',
      rgb: '129, 140, 248',
      rgbDeep: '93, 85, 246',
    },
    isTeamAllowed: false,
    maxMembers: 1,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 3,
  },
  'video-editing': {
    id: 'video-editing',
    title: 'VIDEO EDITING',
    idPrefix: 'SYNC26-VIDE',
    bright: '#D946EF',
    mid: '#9836F0',
    deep: '#6B21A8',
    light: '#F0ABFC',
    rgb: '217, 70, 239',
    rgbDeep: '152, 54, 240',
    btnGradient: 'linear-gradient(135deg, #D946EF 0%, #6B21A8 58%, #3B0764 100%)',
    navTheme: {
      light: '#F0ABFC',
      bright: '#D946EF',
      mid: '#9836F0',
      deep: '#6B21A8',
      rgb: '217, 70, 239',
      rgbDeep: '152, 54, 240',
    },
    isTeamAllowed: false,
    maxMembers: 1,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 3,
  },
  'game-design': {
    id: 'game-design',
    title: 'GAME DESIGN',
    idPrefix: 'SYNC26-GAME',
    bright: '#1AD6FF',
    mid: '#027EBE',
    deep: '#035388',
    light: '#BAE6FD',
    rgb: '26, 214, 255',
    rgbDeep: '2, 126, 190',
    btnGradient: 'linear-gradient(135deg, #1AD6FF 0%, #035388 58%, #072947 100%)',
    navTheme: {
      light: '#BAE6FD',
      bright: '#1AD6FF',
      mid: '#027EBE',
      deep: '#035388',
      rgb: '26, 214, 255',
      rgbDeep: '2, 126, 190',
    },
    isTeamAllowed: true,
    maxMembers: 4,
    confirmationHeadline: 'NOW DESIGN YOUR GAME',
    rulesPagesCount: 3,
  },
  aspect: {
    id: 'aspect',
    title: 'ASPECT',
    subtitle: 'ESPORTS ARENA',
    idPrefix: 'SYNC26-ASPE',
    bright: '#FFB727',
    mid: '#C88A16',
    deep: '#7A5008',
    light: '#FDE68A',
    rgb: '255, 183, 39',
    rgbDeep: '168, 113, 12',
    btnGradient: 'linear-gradient(135deg, #FFB727 0%, #7A5008 58%, #3D2604 100%)',
    navTheme: {
      light: '#FDE68A',
      bright: '#FFB727',
      mid: '#C88A16',
      deep: '#7A5008',
      rgb: '255, 183, 39',
      rgbDeep: '168, 113, 12',
    },
    isTeamAllowed: true,
    maxMembers: 5,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 2,
  },
  odyssey: {
    id: 'odyssey',
    title: 'ODYSSEY',
    subtitle: 'QUIZ COMPETITION',
    idPrefix: 'SYNC26-ODYS',
    bright: '#47D57B',
    mid: '#27945B',
    deep: '#165D3D',
    light: '#A7F3D0',
    rgb: '71, 213, 123',
    rgbDeep: '22, 93, 61',
    btnGradient: 'linear-gradient(135deg, #47D57B 0%, #165D3D 58%, #0A2E1E 100%)',
    navTheme: {
      light: '#A7F3D0',
      bright: '#47D57B',
      mid: '#27945B',
      deep: '#165D3D',
      rgb: '71, 213, 123',
      rgbDeep: '22, 93, 61',
    },
    isTeamAllowed: true,
    maxMembers: 4,
    confirmationHeadline: 'WELCOME TO ODYSSEY',
    rulesPagesCount: 1,
  },
  'web-design': {
    id: 'web-design',
    title: 'WEB DESIGN',
    idPrefix: 'SYNC26-WEB-',
    bright: '#38BDF8',
    mid: '#2C62EF',
    deep: '#1E40AF',
    light: '#93C5FD',
    rgb: '56, 189, 248',
    rgbDeep: '44, 98, 239',
    btnGradient: 'linear-gradient(135deg, #38BDF8 0%, #1E40AF 58%, #172554 100%)',
    navTheme: {
      light: '#93C5FD',
      bright: '#38BDF8',
      mid: '#2C62EF',
      deep: '#1E40AF',
      rgb: '56, 189, 248',
      rgbDeep: '44, 98, 239',
    },
    isTeamAllowed: false,
    maxMembers: 1,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 2,
  },
  algorithm: {
    id: 'algorithm',
    title: 'ALGORITHM',
    idPrefix: 'SYNC26-ALGO',
    bright: '#22D3EE',
    mid: '#0D9488',
    deep: '#115E59',
    light: '#A5F3FC',
    rgb: '34, 211, 238',
    rgbDeep: '13, 148, 136',
    btnGradient: 'linear-gradient(135deg, #22D3EE 0%, #115E59 58%, #042F2E 100%)',
    navTheme: {
      light: '#A5F3FC',
      bright: '#22D3EE',
      mid: '#0D9488',
      deep: '#115E59',
      rgb: '34, 211, 238',
      rgbDeep: '13, 148, 136',
    },
    isTeamAllowed: false,
    maxMembers: 1,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 2,
  },
  'iot-innovation': {
    id: 'iot-innovation',
    title: 'IOT INNOVATION',
    idPrefix: 'SYNC26-IOT',
    bright: '#36E8D0',
    mid: '#12C9B1',
    deep: '#0A7D6E',
    light: '#A6FFF3',
    rgb: '54, 232, 208',
    rgbDeep: '18, 201, 177',
    btnGradient: 'linear-gradient(135deg, #36E8D0 0%, #0A7D6E 58%, #04362F 100%)',
    navTheme: {
      light: '#A6FFF3',
      bright: '#36E8D0',
      mid: '#12C9B1',
      deep: '#0A7D6E',
      rgb: '54, 232, 208',
      rgbDeep: '18, 201, 177',
    },
    isTeamAllowed: true,
    maxMembers: 4,
    confirmationHeadline: 'REGISTRATION CONFIRMED',
    rulesPagesCount: 2,
  },
};

export const WEB_ASCII_COLORS = ['#071430', '#16296b', '#1e3fd8', '#1976d2', '#38bdf8', '#22d3ee'];
export const LOGO_BLINDS_COLORS = ['#282281', '#4D45E1'];
export const ODYSSEY_COLORS = ['#47D57B', '#165D3D', '#0b3320'];

export const ODYSSEY_TEAMS = ['TEAM A', 'TEAM B', 'TEAM C'];

export const ODYSSEY_TOPICS = [
  'Networking',
  'Programming and Database',
  'AI & ML',
  'IoT',
  'General ICT',
];

export const ASPECT_GENERAL_INTRO_TEXT =
  "Gamer, this is your opportunity, seize your moment. All tournament events are open to students in Grades 6 through 13. To ensure fair play, account sharing or having another individual compete on a registered student's behalf is strictly prohibited. Additionally, the use of third-party software, hacks, scripts, and the exploitation of map glitches are completely banned across all matches.";

export const VALORANT_INTER_RULES = [
  'Open strictly to school teams representing registered educational institutions across the island.',
  'Each team must consist of 5 active players from the same school (Grades 6–13).',
  'All matches will follow standard competitive tournament mode rules with official map veto procedures.',
  'Players must present valid school identification upon verification and report 20 minutes prior to match time.',
  'Any form of third-party software, exploits, or unsportsmanlike conduct results in immediate disqualification.',
];

export const COD4_INTRA_RULES = [
  'Exclusive to current students of Dharmaraja College competing on the official Sync’26 LAN setup.',
  'Teams may register up to 5 players (Captain + up to 4 team members) with valid class details.',
  'Matches will be played on Call of Duty 4: Modern Warfare (Promod / Competitive LAN ruleset).',
  'Personal peripherals (mouse, headset, mousepad) are permitted subject to referee inspection.',
  'Referee decisions on LAN connection drops, round restarts, and rule enforcement are final.',
];

export const GAME_DESIGN_CRITERIA = [
  {
    title: 'Gameplay & Genre Execution',
    detail:
      'The game should offer engaging and enjoyable gameplay while effectively implementing the core mechanics of the Roguelike or Boss-Rush genre.',
  },
  {
    title: 'Theme & Fantasy Integration',
    detail:
      'The game should incorporate fantasy elements creatively and meaningfully into its world, characters, story or gameplay.',
  },
  {
    title: 'Technical Stability & Playability',
    detail:
      'The game should function correctly, run smoothly and be free from major bugs or technical issues that affect gameplay.',
  },
  {
    title: 'Visuals, Audio & User Experience',
    detail:
      'Visuals, audio and user experience should demonstrate clear controls, an accessible interface and enjoyable interactions.',
  },
  {
    title: 'Creativity & Overall Polish',
    detail:
      'The game should demonstrate creative ideas, a distinctive identity and attention to detail in its overall design and presentation.',
  },
];
