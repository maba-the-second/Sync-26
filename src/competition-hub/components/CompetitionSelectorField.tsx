import React from 'react';
import type { SyncEventId } from './EventCardsGrid';
import { TypedDropdownValue } from './TypewriterHelpers';

export interface SharedRegistrationDraft {
  schoolName: string;
  leaderName: string;
  leaderGrade: string;
  email: string;
  whatsapp: string;
  teamName: string;
}

export const EMPTY_REGISTRATION_DRAFT: SharedRegistrationDraft = {
  schoolName: '',
  leaderName: '',
  leaderGrade: '',
  email: '',
  whatsapp: '',
  teamName: '',
};

export function normalizePaddedGrade(grade?: string): string {
  if (!grade) return '';
  const match = grade.trim().match(/^Grade\s+0?(\d{1,2})$/i);
  if (!match) return '';
  const num = Number(match[1]);
  if (num < 6 || num > 13) return '';
  return `Grade ${num < 10 ? `0${num}` : String(num)}`;
}

export function normalizeUnpaddedGrade(grade?: string): string {
  if (!grade) return '';
  const match = grade.trim().match(/^Grade\s+0?(\d{1,2})$/i);
  if (!match) return '';
  const num = Number(match[1]);
  if (num < 6 || num > 13) return '';
  return `Grade ${num}`;
}

export interface CompetitionOption {
  id: SyncEventId;
  label: string;
  dotColor: string;
}

export const ALL_COMPETITION_OPTIONS: CompetitionOption[] = [
  { id: 'graphic-design', label: 'Graphic Design', dotColor: '#FB923C' },
  { id: 'logo-design', label: 'Logo Design', dotColor: '#FF3B4E' },
  { id: 'video-editing', label: 'Video Editing', dotColor: '#D946EF' },
  { id: 'game-design', label: 'Game Design Challenge', dotColor: '#1AD6FF' },
  { id: 'aspect', label: 'Aspect Esports Arena', dotColor: '#FFB727' },
  { id: 'odyssey', label: 'Odyssey Quiz Competition', dotColor: '#47D57B' },
  { id: 'web-design', label: 'Web Design', dotColor: '#38BDF8' },
  { id: 'algorithm', label: 'Algorithm', dotColor: '#22D3EE' },
  { id: 'iot-innovation', label: 'IoT Innovation', dotColor: '#34D399' },
];

type SelectorTheme = 'hub' | 'gamedev' | 'aspect' | 'odyssey' | 'iot';

interface CompetitionSelectorFieldProps {
  currentId: SyncEventId;
  isOpen: boolean;
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSelect: (id: SyncEventId) => void;
  theme: SelectorTheme;
  accentColor: string;
  animateOnMount?: boolean;
}

export function CompetitionSelectorField({
  currentId,
  isOpen,
  onToggle,
  onSelect,
  theme,
  accentColor,
  animateOnMount = false,
}: CompetitionSelectorFieldProps) {
  const activeOption =
    ALL_COMPETITION_OPTIONS.find((opt) => opt.id === currentId) || ALL_COMPETITION_OPTIONS[0];

  const getButtonSurface = () => {
    if (theme === 'iot') {
      return `dropdown-trigger w-full rounded-xl bg-black border ${
        isOpen ? 'border-[#36e8d0]' : 'border-white/15 hover:border-[#36e8d0]/60'
      } px-3.5 py-2.5 text-[13.5px] font-medium text-white flex items-center justify-between transition-all duration-200 cursor-pointer`;
    }
    if (theme === 'gamedev') {
      return `w-full rounded-xl bg-gradient-to-r from-[#06101b] to-[#0a1929] border ${
        isOpen ? 'border-[#1AD6FF]' : 'border-[#027EBE]/60 hover:border-[#1AD6FF]/75'
      } px-4 py-3 text-sm font-medium text-white flex items-center justify-between transition-all duration-200 cursor-pointer`;
    }
    if (theme === 'aspect') {
      return `w-full rounded-xl bg-gradient-to-r from-[#0e0b07] to-[#17120b] border ${
        isOpen ? 'border-[#FFB727]' : 'border-[#7A5008]/60 hover:border-[#FFB727]/75'
      } px-4 py-3 text-sm font-medium text-white flex items-center justify-between transition-all duration-200 cursor-pointer`;
    }
    if (theme === 'odyssey') {
      return `w-full rounded-xl bg-gradient-to-r from-[#090e0b] to-[#0d1611] border ${
        isOpen ? 'border-[#47D57B]' : 'border-[#165D3D]/60 hover:border-[#47D57B]/75'
      } px-4 py-3 text-sm font-medium text-white flex items-center justify-between transition-all duration-200 cursor-pointer`;
    }
    return 'dropdown-trigger w-full rounded-[10.5px] bg-[#09090e] px-4 py-3 text-sm font-medium text-white flex items-center justify-between transition-all cursor-pointer';
  };

  const getOptionActiveClass = () => {
    if (theme === 'iot') return 'bg-[#12c9b1]/25 text-[#5ef2de] font-semibold';
    if (theme === 'gamedev') return 'bg-[#027EBE]/45 text-white font-semibold';
    if (theme === 'aspect') return 'bg-[#7A5008]/50 text-white font-semibold';
    if (theme === 'odyssey') return 'bg-[#165D3D]/50 text-white font-semibold';
    return 'bg-white/10 text-white font-semibold';
  };

  const getOptionIdleClass = () => {
    if (theme === 'iot') return 'text-white/80 hover:bg-[#12c9b1]/15 hover:text-white';
    if (theme === 'gamedev') return 'text-zinc-300 hover:bg-[#027EBE]/25 hover:text-white';
    if (theme === 'aspect') return 'text-zinc-300 hover:bg-[#7A5008]/30 hover:text-white';
    if (theme === 'odyssey') return 'text-zinc-300 hover:bg-[#165D3D]/30 hover:text-white';
    return 'text-zinc-300 hover:bg-white/[0.07] hover:text-white';
  };

  const triggerButton = (
    <button
      type="button"
      onClick={onToggle}
      className={getButtonSurface()}
    >
      <span className="flex items-center gap-3 min-w-0">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{
            backgroundColor: activeOption.dotColor,
            boxShadow: `0 0 10px ${activeOption.dotColor}`,
          }}
        />
        <TypedDropdownValue
          value={activeOption.label}
          placeholder="Select Competition"
          caretColor={accentColor}
          className="truncate"
          animateOnMount={animateOnMount}
        />
      </span>
      <span
        style={{ color: accentColor }}
        className={`text-xs shrink-0 ml-2 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
      >
        ▾
      </span>
    </button>
  );

  return (
    <div className={`space-y-2 relative ${isOpen ? 'z-50' : 'z-20'}`}>
      <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">
        SELECTED COMPETITION <span style={{ color: accentColor }}>*</span>
      </label>
      <div className="relative">
        {theme === 'hub' ? (
          <div
            className={`rounded-xl p-[1.5px] transition-all duration-300 ${
              isOpen ? 'input-focus-gradient-border' : 'input-idle-border'
            }`}
          >
            {triggerButton}
          </div>
        ) : (
          triggerButton
        )}

        {isOpen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute left-0 right-0 mt-1.5 z-50 max-h-64 overflow-y-auto cyber-scroll rounded-xl liquid-glass-dropdown animate-glass-popover"
          >
            {ALL_COMPETITION_OPTIONS.map((opt) => {
              const isSelected = opt.id === currentId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelect(opt.id)}
                  className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected ? getOptionActiveClass() : getOptionIdleClass()
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: opt.dotColor,
                      boxShadow: isSelected ? `0 0 8px ${opt.dotColor}` : 'none',
                    }}
                  />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
