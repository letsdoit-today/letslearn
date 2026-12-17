import { useRef, type ReactNode } from 'react';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { trackSliderChange } from '@/hooks/useEngagementEvents';

export interface ParamSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  formatValue?: (value: number) => string;
  helper?: ReactNode;
  snap?: (value: number) => number;
}

export function ParamSlider({
  label,
  value,
  min,
  max,
  step,
  onValueChange,
  disabled,
  formatValue,
  helper,
  snap,
}: ParamSliderProps) {
  const display = formatValue ? formatValue(value) : String(value);
  const draggingRef = useRef(false);
  const stopDragging = () => {
    draggingRef.current = false;
  };
  return (
    <div
      className="space-y-1"
      onPointerDown={() => {
        draggingRef.current = true;
      }}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onLostPointerCapture={stopDragging}
    >
      <Label>
        {label}: {display}
      </Label>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(vals) =>
          onValueChange(snap && draggingRef.current ? snap(vals[0]) : vals[0])
        }
        onValueCommit={() => trackSliderChange(label)}
      />
      {helper}
    </div>
  );
}