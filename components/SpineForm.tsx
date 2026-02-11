
import React from 'react';
import { CONCEPT_SPINE_STEPS } from '../constants';

interface SpineFormProps {
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
}

export const SpineForm: React.FC<SpineFormProps> = ({ values, onChange }) => {
  return (
    <div className="space-y-6">
      <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 mb-6">
        <h3 className="text-indigo-900 font-bold flex items-center gap-2 mb-1">
          🧠 Concept Spine Thinking
        </h3>
        <p className="text-indigo-700 text-sm">
          A project is not just a workflow; it is a designed solution. Detail your thinking for each step below.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CONCEPT_SPINE_STEPS.map((step) => (
          <div key={step.key} className="flex flex-col">
            <label className="text-sm font-semibold text-slate-700 mb-1 flex items-center justify-between">
              {step.label}
              <span className="text-[10px] text-slate-400 font-normal italic">Mandatory</span>
            </label>
            <p className="text-xs text-slate-500 mb-2">{step.description}</p>
            <textarea
              required
              rows={3}
              value={values[step.key] || ''}
              onChange={(e) => onChange(step.key, e.target.value)}
              placeholder={`Detail your ${step.label.toLowerCase()}...`}
              className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
