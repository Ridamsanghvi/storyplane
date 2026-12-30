import { Download, ImagePlus, Layers, LayoutTemplate, Palette } from 'lucide-react';

export type WorkbenchStep = 'template' | 'photos' | 'style' | 'layers' | 'save';

interface TopStepNavProps {
  activeStep: WorkbenchStep;
  unlockedStage: number;
  onChangeStep: (step: WorkbenchStep) => void;
}

const STEP_ITEMS: {
  id: WorkbenchStep;
  label: string;
  minStage: number;
  Icon: typeof LayoutTemplate;
}[] = [
  { id: 'template', label: 'Template', minStage: 1, Icon: LayoutTemplate },
  { id: 'photos', label: 'Photos', minStage: 2, Icon: ImagePlus },
  { id: 'style', label: 'Style', minStage: 3, Icon: Palette },
  { id: 'layers', label: 'Layers', minStage: 3, Icon: Layers },
  { id: 'save', label: 'Save', minStage: 4, Icon: Download },
];

export function TopStepNav({ activeStep, unlockedStage, onChangeStep }: TopStepNavProps) {
  const visibleSteps = STEP_ITEMS.filter((s) => unlockedStage >= s.minStage);

  return (
    <nav
      className="top-step-nav"
      role="tablist"
      aria-label="Editor sections"
      style={{ gridTemplateColumns: `repeat(${visibleSteps.length}, minmax(0, 1fr))` }}
    >
      {visibleSteps.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={activeStep === id}
          className={`step-btn ${activeStep === id ? 'active' : ''}`}
          onClick={() => onChangeStep(id)}
        >
          <Icon size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
