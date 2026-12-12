import type { SyncEventId } from '../components/EventCardsGrid';
import { supabase } from '../../lib/supabaseClient';

export type RegistrationStatus = 'Pending' | 'Verified' | 'Flagged';

export interface RegistrationMember {
  name: string;
  grade: string;
}

export interface SyncRegistration {
  id: string;
  competitionId: SyncEventId;
  competitionLabel: string;
  division?: string | null;
  entryType: 'Solo' | 'Team';
  school: string;
  teamName: string | null;
  leaderName: string;
  leaderGrade: string;
  members: RegistrationMember[];
  email: string;
  whatsapp: string;
  hackerrankHandle?: string | null;
  status: RegistrationStatus;
  notes?: string;
  submittedAt: string;
}

export interface FlattenedCompetitorRow {
  rowKey: string;
  registrationId: string;
  competitionId: SyncEventId;
  competitionLabel: string;
  division: string | null;
  role: 'Solo' | 'Leader' | 'Member';
  name: string;
  grade: string;
  school: string;
  teamName: string | null;
  whatsapp: string;
  email: string;
  hackerrankHandle: string | null;
  status: RegistrationStatus;
  submittedAt: string;
}

export interface CompetitionMeta {
  id: SyncEventId;
  label: string;
  shortLabel: string;
  accent: string;
  mode: 'Solo' | 'Team' | 'Solo / Team';
  maxMembers: number;
}

export const COMPETITION_CATALOG: CompetitionMeta[] = [
  { id: 'graphic-design', label: 'Graphic Design', shortLabel: 'Graphic', accent: '#FB923C', mode: 'Solo', maxMembers: 1 },
  { id: 'logo-design', label: 'Logo Design', shortLabel: 'Logo', accent: '#818CF8', mode: 'Solo', maxMembers: 1 },
  { id: 'video-editing', label: 'Video Editing', shortLabel: 'Video', accent: '#D946EF', mode: 'Solo', maxMembers: 1 },
  { id: 'game-design', label: 'Game Design', shortLabel: 'Game Dev', accent: '#1AD6FF', mode: 'Solo / Team', maxMembers: 4 },
  { id: 'aspect', label: 'Aspect Esports', shortLabel: 'Aspect', accent: '#FFB727', mode: 'Team', maxMembers: 5 },
  { id: 'odyssey', label: 'Odyssey Quiz', shortLabel: 'Odyssey', accent: '#47D57B', mode: 'Team', maxMembers: 4 },
  { id: 'web-design', label: 'Web Design', shortLabel: 'Web', accent: '#38BDF8', mode: 'Solo', maxMembers: 1 },
  { id: 'algorithm', label: 'Algorithm', shortLabel: 'Algorithm', accent: '#22D3EE', mode: 'Solo', maxMembers: 1 },
  { id: 'iot-innovation', label: 'IoT Innovation', shortLabel: 'IoT', accent: '#36E8D0', mode: 'Solo / Team', maxMembers: 4 },
];

export const COMPETITION_META_MAP: Record<SyncEventId, CompetitionMeta> = COMPETITION_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SyncEventId, CompetitionMeta>
);

export const REGISTRATIONS_STORAGE_KEY = 'sync26_registrations';
export const LEGACY_GAMEDEV_STORAGE_KEY = 'sync26_gamedev_registrations';
export const REGISTRATIONS_UPDATED_EVENT = 'sync26:registrations-updated';

export function resolveCompetitionId(rawName?: string | null, rawId?: string | null): SyncEventId {
  if (rawId && rawId in COMPETITION_META_MAP) {
    return rawId as SyncEventId;
  }
  const text = (rawName || '').toLowerCase();
  if (text.includes('graphic')) return 'graphic-design';
  if (text.includes('logo')) return 'logo-design';
  if (text.includes('video')) return 'video-editing';
  if (text.includes('game')) return 'game-design';
  if (text.includes('aspect') || text.includes('valorant') || text.includes('cod') || text.includes('esport')) {
    return 'aspect';
  }
  if (text.includes('odyssey') || text.includes('quiz')) return 'odyssey';
  if (text.includes('web')) return 'web-design';
  if (text.includes('algo')) return 'algorithm';
  if (text.includes('iot') || text.includes('innovation')) return 'iot-innovation';
  return 'graphic-design';
}

function normalizeGrade(grade?: string | null): string {
  if (!grade) return '';
  const trimmed = String(grade).trim();
  const m = trimmed.match(/^grade\s*0?(\d{1,2})$/i);
  if (m) {
    const num = Number(m[1]);
    return `Grade ${num < 10 ? `0${num}` : num}`;
  }
  return trimmed;
}

function normalizeRawRecord(raw: any, fallbackIndex: number): SyncRegistration | null {
  if (!raw || typeof raw !== 'object') return null;

  const rawCompText = String(raw.competitionLabel || raw.competition || raw.event || '');
  const competitionId = resolveCompetitionId(rawCompText, raw.competitionId);
  const meta = COMPETITION_META_MAP[competitionId];

  const membersRaw = Array.isArray(raw.members) ? raw.members : [];
  const members: RegistrationMember[] = membersRaw
    .map((m: any) => ({
      name: String(m?.name || '').trim(),
      grade: normalizeGrade(m?.grade),
    }))
    .filter((m: RegistrationMember) => m.name.length > 0);

  const leaderName = String(raw.leaderName ?? raw.leader?.name ?? raw.captainName ?? '').trim();
  const leaderGrade = normalizeGrade(raw.leaderGrade ?? raw.leader?.grade ?? raw.captainGrade ?? '');
  const email = String(raw.email ?? raw.contact?.email ?? '').trim();
  const whatsapp = String(raw.whatsapp ?? raw.contact?.whatsapp ?? '').trim();
  const school = String(raw.school ?? '').trim();
  const teamName = raw.teamName ? String(raw.teamName).trim() : null;

  let division: string | null = raw.division ? String(raw.division).trim() : null;
  if (!division && competitionId === 'aspect') {
    if (rawCompText.toLowerCase().includes('intra')) division = 'Intra-School (COD4 LAN)';
    else if (rawCompText.toLowerCase().includes('inter')) division = 'Inter-School (Valorant)';
  }

  const entryType: 'Solo' | 'Team' =
    raw.entryType === 'Team' ||
    raw.entryType === 'Solo'
      ? raw.entryType
      : members.length > 0 || Boolean(teamName) || meta.mode === 'Team'
      ? 'Team'
      : 'Solo';

  const status: RegistrationStatus =
    raw.status === 'Verified' || raw.status === 'Flagged' || raw.status === 'Pending'
      ? raw.status
      : 'Pending';

  const id = String(
    raw.id || `SYNC26-${competitionId.slice(0, 4).toUpperCase()}-${100000 + fallbackIndex}`
  );

  return {
    id,
    competitionId,
    competitionLabel: meta.label,
    division,
    entryType,
    school,
    teamName,
    leaderName,
    leaderGrade,
    members,
    email,
    whatsapp,
    hackerrankHandle: raw.hackerrankHandle ? String(raw.hackerrankHandle).trim() : null,
    status,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    submittedAt:
      typeof raw.submittedAt === 'string' && !Number.isNaN(Date.parse(raw.submittedAt))
        ? raw.submittedAt
        : new Date().toISOString(),
  };
}

function notifyUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REGISTRATIONS_UPDATED_EVENT));
  }
}

export function loadRegistrations(): SyncRegistration[] {
  if (typeof window === 'undefined') return [];
  const merged: SyncRegistration[] = [];
  const seenIds = new Set<string>();

  const ingestKey = (storageKey: string) => {
    try {
      const rawText = window.localStorage.getItem(storageKey);
      if (!rawText) return;
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed)) return;
      parsed.forEach((item, idx) => {
        const normalized = normalizeRawRecord(item, merged.length + idx);
        if (normalized && !seenIds.has(normalized.id)) {
          seenIds.add(normalized.id);
          merged.push(normalized);
        }
      });
    } catch {
    }
  };

  ingestKey(REGISTRATIONS_STORAGE_KEY);
  ingestKey(LEGACY_GAMEDEV_STORAGE_KEY);

  return merged.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

function persistCanonical(records: SyncRegistration[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(records));
    if (window.localStorage.getItem(LEGACY_GAMEDEV_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_GAMEDEV_STORAGE_KEY);
    }
  } catch {
  }
  notifyUpdated();
}

function toSupabaseRegistrationRow(record: SyncRegistration) {
  return {
    id: record.id,
    competition_id: record.competitionId,
    competition_label: record.competitionLabel,
    division: record.division ?? null,
    entry_type: record.entryType,
    school: record.school.trim(),
    team_name: record.teamName?.trim() || null,
    leader_name: record.leaderName.trim(),
    leader_grade: record.leaderGrade,
    members: record.members,
    email: record.email.trim(),
    whatsapp: record.whatsapp.replace(/[^\d+]/g, ''),
    hackerrank_handle: record.hackerrankHandle?.trim() || null,
    status: 'Pending' as const,
    notes: '',
    submitted_at: record.submittedAt,
  };
}

export async function syncRegistrationToSupabase(
  record: SyncRegistration
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }
  try {
    // Do not chain .select() here: RLS intentionally blocks anon SELECT on registrations to protect PII.
    const { error } = await supabase
      .from('registrations')
      .insert(toSupabaseRegistrationRow(record));

    if (error) {
      console.error('[SYNC26] Supabase registration insert error:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected Supabase error';
    console.error('[SYNC26] Supabase registration insert exception:', message);
    return { ok: false, error: message };
  }
}

export function saveRegistration(
  input: Omit<SyncRegistration, 'id' | 'competitionLabel' | 'status' | 'submittedAt'> & {
    id?: string;
    status?: RegistrationStatus;
    submittedAt?: string;
  }
): SyncRegistration {
  const meta = COMPETITION_META_MAP[input.competitionId];
  const record: SyncRegistration = {
    id:
      input.id ||
      `SYNC26-${input.competitionId.slice(0, 4).toUpperCase()}-${Math.floor(
        100000 + Math.random() * 900000
      )}`,
    competitionId: input.competitionId,
    competitionLabel: meta.label,
    division: input.division ?? null,
    entryType: input.entryType,
    school: input.school.trim(),
    teamName: input.teamName?.trim() ? input.teamName.trim() : null,
    leaderName: input.leaderName.trim(),
    leaderGrade: normalizeGrade(input.leaderGrade),
    members: (input.members || [])
      .map((m) => ({ name: m.name.trim(), grade: normalizeGrade(m.grade) }))
      .filter((m) => m.name.length > 0),
    email: input.email.trim(),
    whatsapp: input.whatsapp.replace(/[^\d+]/g, ''),
    hackerrankHandle: input.hackerrankHandle?.trim() ? input.hackerrankHandle.trim() : null,
    status: input.status || 'Pending',
    notes: input.notes || '',
    submittedAt: input.submittedAt || new Date().toISOString(),
  };

  const current = loadRegistrations();
  persistCanonical([record, ...current.filter((r) => r.id !== record.id)]);
  void syncRegistrationToSupabase(record);
  return record;
}

export function updateRegistration(
  id: string,
  patch: Partial<Omit<SyncRegistration, 'id' | 'competitionLabel'>>
): SyncRegistration[] {
  const current = loadRegistrations();
  const next = current.map((item) => {
    if (item.id !== id) return item;
    const nextCompId = patch.competitionId ?? item.competitionId;
    return {
      ...item,
      ...patch,
      competitionId: nextCompId,
      competitionLabel: COMPETITION_META_MAP[nextCompId].label,
      leaderGrade: patch.leaderGrade !== undefined ? normalizeGrade(patch.leaderGrade) : item.leaderGrade,
      members:
        patch.members !== undefined
          ? patch.members
              .map((m) => ({ name: m.name.trim(), grade: normalizeGrade(m.grade) }))
              .filter((m) => m.name.length > 0)
          : item.members,
    };
  });
  persistCanonical(next);
  return next;
}

export function deleteRegistration(id: string): SyncRegistration[] {
  const next = loadRegistrations().filter((item) => item.id !== id);
  persistCanonical(next);
  return next;
}

export function flattenAllCompetitors(records: SyncRegistration[]): FlattenedCompetitorRow[] {
  const rows: FlattenedCompetitorRow[] = [];
  records.forEach((rec) => {
    const isTeam = rec.entryType === 'Team' || rec.members.length > 0;
    rows.push({
      rowKey: `${rec.id}-leader`,
      registrationId: rec.id,
      competitionId: rec.competitionId,
      competitionLabel: rec.competitionLabel,
      division: rec.division ?? null,
      role: isTeam ? 'Leader' : 'Solo',
      name: rec.leaderName || '—',
      grade: rec.leaderGrade || '—',
      school: rec.school || '—',
      teamName: rec.teamName,
      whatsapp: rec.whatsapp || '—',
      email: rec.email || '—',
      hackerrankHandle: rec.hackerrankHandle ?? null,
      status: rec.status,
      submittedAt: rec.submittedAt,
    });

    rec.members.forEach((member, idx) => {
      rows.push({
        rowKey: `${rec.id}-member-${idx}`,
        registrationId: rec.id,
        competitionId: rec.competitionId,
        competitionLabel: rec.competitionLabel,
        division: rec.division ?? null,
        role: 'Member',
        name: member.name,
        grade: member.grade || '—',
        school: rec.school || '—',
        teamName: rec.teamName,
        whatsapp: rec.whatsapp || '—',
        email: rec.email || '—',
        hackerrankHandle: null,
        status: rec.status,
        submittedAt: rec.submittedAt,
      });
    });
  });
  return rows;
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val == null ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCompetitionCsv(records: SyncRegistration[], filenamePrefix: string) {
  const headers = [
    'Registration ID',
    'Competition',
    'Division',
    'Entry Type',
    'School',
    'Team Name',
    'Contestant / Leader Name',
    'Grade',
    'Team Members',
    'Total Participants',
    'WhatsApp',
    'Email',
    'HackerRank',
    'Status',
    'Notes',
    'Registered At',
  ];
  const rows = records.map((r) => [
    r.id,
    r.competitionLabel,
    r.division || '',
    r.entryType,
    r.school,
    r.teamName || '',
    r.leaderName,
    r.leaderGrade,
    r.members.map((m) => (m.grade ? `${m.name} (${m.grade})` : m.name)).join(' ; '),
    1 + r.members.length,
    r.whatsapp,
    r.email,
    r.hackerrankHandle || '',
    r.status,
    r.notes || '',
    new Date(r.submittedAt).toLocaleString(),
  ]);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`${filenamePrefix}_${stamp}.csv`, headers, rows);
}

export function exportAllCompetitorsCsv(rows: FlattenedCompetitorRow[]) {
  const headers = [
    'Registration ID',
    'Competitor Name',
    'Role',
    'Grade',
    'Competition',
    'Division',
    'School',
    'Team Name',
    'WhatsApp',
    'Email',
    'HackerRank',
    'Status',
    'Registered At',
  ];
  const csvRows = rows.map((r) => [
    r.registrationId,
    r.name,
    r.role,
    r.grade,
    r.competitionLabel,
    r.division || '',
    r.school,
    r.teamName || '',
    r.whatsapp,
    r.email,
    r.hackerrankHandle || '',
    r.status,
    new Date(r.submittedAt).toLocaleString(),
  ]);
  const stamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`sync26_all_competitors_${stamp}.csv`, headers, csvRows);
}
