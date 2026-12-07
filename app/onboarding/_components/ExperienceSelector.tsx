"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { Profession, ExperienceLevel } from "./OnboardingFlow";

interface ExperienceSelectorProps {
  onSelect: (experience: ExperienceLevel) => void;
  onBack: () => void;
  selectedExperience: ExperienceLevel | null;
  profession: Profession;
}

const experienceLevels = [
  {
    id: "beginner" as ExperienceLevel,
    title: "Beginner",
    subtitle: "0-2 years",
    icon: "🌱",
    description: "New to healthcare or just starting your career",
    features: ["Basic medical terminology", "Fundamental communication skills", "Entry-level scenarios"],
    color: "bg-green-50 border-green-200 hover:bg-green-100",
    selectedColor: "bg-green-100 border-green-500 ring-2 ring-green-200",
    textColor: "text-green-800",
  },
  {
    id: "intermediate" as ExperienceLevel,
    title: "Intermediate",
    subtitle: "2-5 years",
    icon: "📈",
    description: "Some experience in healthcare settings",
    features: ["Advanced medical concepts", "Complex patient interactions", "Professional documentation"],
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    selectedColor: "bg-blue-100 border-blue-500 ring-2 ring-blue-200",
    textColor: "text-blue-800",
  },
  {
    id: "advanced" as ExperienceLevel,
    title: "Advanced",
    subtitle: "5+ years",
    icon: "🏆",
    description: "Experienced healthcare professional",
    features: ["Specialized terminology", "Leadership scenarios", "Complex case studies"],
    color: "bg-purple-50 border-purple-200 hover:bg-purple-100",
    selectedColor: "bg-purple-100 border-purple-500 ring-2 ring-purple-200",
    textColor: "text-purple-800",
  },
];

const professionDisplayNames = {
  nursing: "Nursing",
  medicine: "Medicine",
  veterinary: "Veterinary",
  pharmacy: "Pharmacy",
  physiotherapy: "Physiotherapy",
};

export default function ExperienceSelector({ 
  onSelect, 
  onBack, 
  selectedExperience, 
  profession 
}: ExperienceSelectorProps) {
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const handleCardClick = (experience: ExperienceLevel) => {
    onSelect(experience);
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back button */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={onBack}
          className="text-gray-600 hover:text-gray-800"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to profession selection
        </Button>
      </div>

      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Great choice! 🎯
        </h1>
        <p className="text-xl text-gray-600 mb-2">
          You&apos;ve selected <span className="font-semibold text-indigo-600">{professionDisplayNames[profession]}</span>
        </p>
        <p className="text-lg text-gray-500">
          Now, what&apos;s your experience level in healthcare?
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {experienceLevels.map((level) => {
          const isSelected = selectedExperience === level.id;
          const isHovered = hoveredCard === level.id;

          return (
            <div
              key={level.id}
              className={cn(
                "relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 transform",
                isSelected ? level.selectedColor : level.color,
                (isHovered || isSelected) && "scale-105 shadow-lg"
              )}
              onClick={() => handleCardClick(level.id)}
              onMouseEnter={() => setHoveredCard(level.id)}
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

              <div className="text-center">
                <div className="text-4xl mb-4">{level.icon}</div>
                <h3 className={cn("text-2xl font-bold mb-1", level.textColor)}>
                  {level.title}
                </h3>
                <p className={cn("text-lg font-semibold mb-3", level.textColor)}>
                  {level.subtitle}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  {level.description}
                </p>
                
                <div className="space-y-2">
                  {level.features.map((feature, index) => (
                    <div key={index} className="flex items-center text-xs text-gray-600">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-2" />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>

              {/* Hover effect border */}
              {(isHovered || isSelected) && (
                <div className="absolute inset-0 rounded-xl border-2 border-indigo-300 opacity-50 pointer-events-none" />
              )}
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <p className="text-sm text-gray-500 mb-4">
          This helps us recommend the most appropriate difficulty level for your courses.
          <br />
          You can always adjust this later in your profile settings.
        </p>
        
        {selectedExperience && (
          <div className="mt-6">
            <Button
              onClick={() => onSelect(selectedExperience)}
              size="lg"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 text-lg font-semibold rounded-lg transition-colors duration-200"
            >
              Continue with {experienceLevels.find(l => l.id === selectedExperience)?.title}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
