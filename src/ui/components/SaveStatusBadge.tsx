import {
  Cloud,
  CloudAlert,
  CloudCheck,
  CloudOff,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useI18n } from '../../modules/localization';
import { useSave } from '../../modules/save';
import { soundFX } from '../../game/audio';

interface SaveStatusBadgeProps {
  onClick: () => void;
}

export function SaveStatusBadge({ onClick }: SaveStatusBadgeProps) {
  const { dict, t } = useI18n();
  const { status, retryAttempt } = useSave();

  let label = dict.cloudSave.statusLocalOnly;
  let borderClass = 'border-[#2f2250] bg-[#150e27] text-[#b9add0]';
  let Icon = CloudOff;
  let spin = false;

  switch (status) {
    case 'local_only':
      label = dict.cloudSave.statusLocalOnly;
      borderClass = 'border-[#2f2250] bg-[#150e27] text-[#82739d]';
      Icon = CloudOff;
      break;
    case 'loading':
      label = dict.cloudSave.statusLoading;
      borderClass = 'border-[#4e3882] bg-[#150e27] text-[#c084fc]';
      Icon = Loader2;
      spin = true;
      break;
    case 'idle':
      label = dict.cloudSave.statusIdle;
      borderClass = 'border-[#4e3882] bg-[#150e27] text-[#b9add0]';
      Icon = Cloud;
      break;
    case 'dirty':
      label = dict.cloudSave.statusDirty;
      borderClass = 'border-[#f5c451] bg-[#231908] text-[#fde68a]';
      Icon = Cloud;
      break;
    case 'saving':
      label = dict.cloudSave.statusSaving;
      borderClass = 'border-[#38bdf8] bg-[#0f1f33] text-[#7dd3fc]';
      Icon = Loader2;
      spin = true;
      break;
    case 'saved':
      label = dict.cloudSave.statusSaved;
      borderClass = 'border-[#22c55e] bg-[#0a291a] text-[#86efac]';
      Icon = CloudCheck;
      break;
    case 'retrying':
      label = t('cloudSave.retryingTemplate', { attempt: retryAttempt || 1 });
      borderClass = 'border-[#f5c451] bg-[#231908] text-[#fde68a]';
      Icon = RefreshCw;
      spin = true;
      break;
    case 'conflict':
      label = dict.cloudSave.statusConflict;
      borderClass = 'border-[#e03a5a] bg-[#2a0c18] text-[#fecdd3]';
      Icon = CloudAlert;
      break;
    case 'error':
      label = dict.cloudSave.statusError;
      borderClass = 'border-[#e03a5a] bg-[#2a0c18] text-[#fecdd3]';
      Icon = CloudAlert;
      break;
  }

  return (
    <button
      type="button"
      onClick={() => {
        soundFX.playUiClick();
        onClick();
      }}
      title={dict.cloudSave.heading}
      className={`hidden sm:flex items-center gap-1.5 px-2 py-1 border-2 text-[10px] whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110 transition-colors ${borderClass}`}
      style={{ fontFamily: 'var(--font-pixel)' }}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${spin ? 'animate-spin' : ''}`} />
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}
