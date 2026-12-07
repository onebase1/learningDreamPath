"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Profession } from "./OnboardingFlow";

interface ProfessionSelectorProps {
  onSelect: (profession: Profession) => void;
  selectedProfession: Profession | null;
}

const professions = [
  {
    id: "nursing" as Profession,
    title: "Nursing",
    icon: "🩺",
    description: "Specialized OET preparation for nursing professionals",
    details: "Nursing-specific scenarios, patient care contexts, and professional communication",
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    selectedColor: "bg-blue-100 border-blue-500 ring-2 ring-blue-200",
    textColor: "text-blue-800",
  },
  {
    id: "medicine" as Profession,
    title: "Medicine",
    icon: "⚕️",
    description: "Targeted training for medical doctors",
    details: "Medical case studies, doctor-patient interactions, and clinical documentation",
    color: "bg-green-50 border-green-200 hover:bg-green-100",
    selectedColor: "bg-green-100 border-green-500 ring-2 ring-green-200",
    textColor: "text-green-800",
  },
  {
    id: "veterinary" as Profession,
    title: "Veterinary",
    icon: "🐾",
    description: "Veterinary medicine professionals",
    details: "Animal healthcare scenarios and veterinary practice communication",
    color: "bg-purple-50 border-purple-200 hover:bg-purple-100",
    selectedColor: "bg-purple-100 border-purple-500 ring-2 ring-purple-200",
    textColor: "text-purple-800",
    disabled: true, // Coming soon
  },
];

export default function ProfessionSelector({ onSelect, selectedProfession }: ProfessionSelectorProps) {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const handleCardClick = (profession: Profession, disabled?: boolean) => {
    if (disabled) return;
    onSelect(profession);
  };

  return (
    <div className="max-w-4xl mx-auto" data-testid="profession-selector">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Welcome to DreamPath! 👋
        </h1>
        <p className="text-xl text-gray-600 mb-2">
          Let&apos;s personalize your OET preparation experience
        </p>
        <p className="text-lg text-gray-500">
          Choose your healthcare profession to access specialized training materials
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {professions.map((profession) => {
          const isSelected = selectedProfession === profession.id;
          const isHovered = hoveredCard === profession.id;
          const isDisabled = profession.disabled;

          return (
            <div
              key={profession.id}
              data-testid={`profession-${profession.id}`}
              className={cn(
                "relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 transform",
                isDisabled
                  ? "bg-gray-50 border-gray-200 cursor-not-allowed opacity-60"
                  : isSelected
                  ? profession.selectedColor
                  : profession.color,
                !isDisabled && (isHovered || isSelected) && "scale-105 shadow-lg"
              )}
              onClick={() => handleCardClick(profession.id, isDisabled)}
              onMouseEnter={() => !isDisabled && setHoveredCard(profession.id)}
              onMouseLeave={() => setHoveredCard(null)}
            >
              {/* Selection indicator */}
              {isSelected && (
                <div className="absolute top-4 right-4">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              )}

              {/* Coming soon badge */}
              {isDisabled && (
                <div className="absolute top-4 right-4">
                  <span className="px-2 py-1 text-xs font-semibold text-gray-600 bg-gray-200 rounded-full">
                    Coming Soon
                  </span>
                </div>
              )}

              <div className="text-center">
                <div className="text-4xl mb-4">{profession.icon}</div>
                <h3 className={cn("text-2xl font-bold mb-2", profession.textColor)}>
                  {profession.title}
                </h3>
                <p className={cn("text-sm mb-3", profession.textColor)}>
                  {profession.description}
                </p>
                <p className="text-xs text-gray-600">
                  {profession.details}
                </p>
              </div>

              {/* Hover effect border */}
              {!isDisabled && (isHovered || isSelected) && (
                <div className="absolute inset-0 rounded-xl border-2 border-indigo-300 opacity-50 pointer-events-none" />
              )}
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <p className="text-sm text-gray-500 mb-4">
          Don&apos;t see your profession? We&apos;re expanding our offerings. 
          <br />
          Choose the closest match for now, and we&apos;ll notify you when your specific profession is available.
        </p>
        
        {selectedProfession && (
          <div className="mt-6">
            <Button
              onClick={() => onSelect(selectedProfession)}
              size="lg"
              data-testid="continue-profession"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 text-lg font-semibold rounded-lg transition-colors duration-200"
            >
              Continue with {professions.find(p => p.id === selectedProfession)?.title}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
