import { Download, ImagePlus, Layers, LayoutTemplate, Palette } from 'lucide-react';

export type WorkbenchStep = 'template' | 'photos' | 'style' | 'save' | 'layers';

interface TopStepNavProps {
  activeStep: WorkbenchStep;
  onChangeStep: (step: WorkbenchStep) => void;
}

export function TopStepNav({ activeStep, onChangeStep }: TopStepNavProps) {
  return (
    <nav className="top-step-nav" role="tablist" aria-label="Editor sections">
      <button
        type="button"
        role="tab"
        aria-selected={activeStep === 'template'}
        className={`step-btn ${activeStep === 'template' ? 'active' : ''}`}
        onClick={() => onChangeStep('template')}
      >
        <LayoutTemplate size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
        <span>Template</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeStep === 'photos'}
        className={`step-btn ${activeStep === 'photos' ? 'active' : ''}`}
        onClick={() => onChangeStep('photos')}
      >
        <ImagePlus size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
        <span>Photos</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeStep === 'style'}
        className={`step-btn ${activeStep === 'style' ? 'active' : ''}`}
        onClick={() => onChangeStep('style')}
      >
        <Palette size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
        <span>Style</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeStep === 'save'}
        className={`step-btn ${activeStep === 'save' ? 'active' : ''}`}
        onClick={() => onChangeStep('save')}
      >
        <Download size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
        <span>Save</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeStep === 'layers'}
        className={`step-btn ${activeStep === 'layers' ? 'active' : ''}`}
        onClick={() => onChangeStep('layers')}
      >
        <Layers size={14} strokeWidth={1.75} className="step-icon-hide-xs" />
        <span>Layers</span>
      </button>
    </nav>
  );
}
