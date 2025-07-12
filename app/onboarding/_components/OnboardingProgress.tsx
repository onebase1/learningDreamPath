"use client";

import { cn } from "@/lib/utils";

interface OnboardingProgressProps {
  currentStep: number;
  totalSteps: number;
}

const stepLabels = [
  "Choose Profession",
  "Experience Level", 
  "Complete Setup"
];

export default function OnboardingProgress({ currentStep, totalSteps }: OnboardingProgressProps) {
  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Progress bar */}
      <div className="relative mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">
            Step {currentStep} of {totalSteps}
          </span>
          <span className="text-sm font-medium text-gray-600">
            {Math.round(progressPercentage)}% Complete
          </span>
        </div>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Step indicators */}
      <div className="flex items-center justify-between">
        {stepLabels.map((label, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          const isUpcoming = stepNumber > currentStep;

          return (
            <div key={stepNumber} className="flex flex-col items-center">
              {/* Circle indicator */}
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300",
                  isCompleted && "bg-green-500 text-white",
                  isCurrent && "bg-indigo-600 text-white ring-4 ring-indigo-200",
                  isUpcoming && "bg-gray-200 text-gray-500"
                )}
              >
                {isCompleted ? (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  stepNumber
                )}
              </div>
              
              {/* Step label */}
              <span
                className={cn(
                  "mt-2 text-xs text-center font-medium transition-colors duration-300",
                  isCompleted && "text-green-600",
                  isCurrent && "text-indigo-600",
                  isUpcoming && "text-gray-400"
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Connecting lines */}
      <div className="absolute top-4 left-0 right-0 flex items-center justify-between px-4 -z-10">
        {Array.from({ length: totalSteps - 1 }).map((_, index) => {
          const isCompleted = index + 1 < currentStep;
          return (
            <div
              key={index}
              className={cn(
                "flex-1 h-0.5 mx-2 transition-colors duration-300",
                isCompleted ? "bg-green-500" : "bg-gray-200"
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
