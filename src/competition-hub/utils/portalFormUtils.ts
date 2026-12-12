export interface RosterMember {
  id: number;
  name: string;
  grade: string;
}

export interface PortalRegistrationRecord {
  id: string;
  competition: string;
  school: string;
  teamName: string | null;
  leader: { name: string; grade: string };
  members: RosterMember[];
  email: string;
  whatsapp: string;
  submittedAt: string;
}

export const GRADES_PADDED = [
  'Grade 06',
  'Grade 07',
  'Grade 08',
  'Grade 09',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Grade 13',
] as const;

export const ODYSSEY_GRADES = [
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Grade 13',
] as const;

export const GRADES_UNPADDED = [
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Grade 13',
] as const;

export function getSchoolSuffixSuggestion(val: string): string | null {
  if (!val || val.endsWith(' ')) return null;
  const words = val.trimStart().split(/\s+/);
  if (words.length < 2) return null;
  const lastWord = words[words.length - 1];
  if (!lastWord) return null;
  const lower = lastWord.toLowerCase();
  if (lower === 'c') return 'ollege';
  if (lower === 'v') return 'idyalaya';
  if (lower === 'g') return "irls' College";
  return null;
}

export function getEmailDomainSuggestion(val: string): string | null {
  if (!val || /\s/.test(val)) return null;
  const atIndex = val.indexOf('@');
  if (atIndex <= 0) return null;
  const domainPart = val.slice(atIndex + 1).toLowerCase();
  if (domainPart === '') return 'gmail.com';
  if ('gmail.com'.startsWith(domainPart) && domainPart.startsWith('g') && domainPart !== 'gmail.com') {
    return 'gmail.com'.slice(domainPart.length);
  }
  if ('yahoo.com'.startsWith(domainPart) && domainPart.startsWith('y') && domainPart !== 'yahoo.com') {
    return 'yahoo.com'.slice(domainPart.length);
  }
  if ('outlook.com'.startsWith(domainPart) && domainPart.startsWith('o') && domainPart !== 'outlook.com') {
    return 'outlook.com'.slice(domainPart.length);
  }
  return null;
}

export function isValidWhatsappNumber(raw: string): boolean {
  const cleaned = raw.replace(/\s+/g, '');
  return /^(?:0[78]\d{8}|\+94\d{9})$/.test(cleaned);
}

export function sanitizeWhatsappInput(raw: string): string {
  let sanitized = raw.replace(/[^\d+]/g, '');
  if (sanitized.indexOf('+') > 0) sanitized = sanitized.replace(/\+/g, '');
  return sanitized.startsWith('+') ? sanitized.slice(0, 12) : sanitized.slice(0, 10);
}
