"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ProfessionSelector from "./ProfessionSelector";
import ExperienceSelector from "./ExperienceSelector";
import OnboardingProgress from "./OnboardingProgress";
import OnboardingComplete from "./OnboardingComplete";
import { toast } from "react-hot-toast";

interface OnboardingFlowProps {
  userId: string;
}

export type Profession = "nursing" | "medicine" | "veterinary" | "pharmacy" | "physiotherapy";
export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export default function OnboardingFlow({ userId }: OnboardingFlowProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProfession, setSelectedProfession] = useState<Profession | null>(null);
  const [selectedExperience, setSelectedExperience] = useState<ExperienceLevel | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const totalSteps = 3;

  const handleProfessionSelect = (profession: Profession) => {
    setSelectedProfession(profession);
    setCurrentStep(2);
  };

  const handleExperienceSelect = (experience: ExperienceLevel) => {
    setSelectedExperience(experience);
    setCurrentStep(3);
  };

  const handleComplete = async () => {
    if (!selectedProfession || !selectedExperience) return;

    setIsLoading(true);
    try {
      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          profession: selectedProfession,
          experienceLevel: selectedExperience,
        }),
      });

      if (response.ok) {
        // Show completion step briefly, then redirect
        setTimeout(() => {
          router.push("/dashboard");
        }, 2000);
      } else {
        throw new Error("Failed to complete onboarding");
      }
    } catch (error) {
      console.error("Onboarding error:", error);
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <OnboardingProgress currentStep={currentStep} totalSteps={totalSteps} />
      
      <div className="mt-8">
        {currentStep === 1 && (
          <ProfessionSelector
            onSelect={handleProfessionSelect}
            selectedProfession={selectedProfession}
          />
        )}
        
        {currentStep === 2 && (
          <ExperienceSelector
            onSelect={handleExperienceSelect}
            onBack={handleBack}
            selectedExperience={selectedExperience}
            profession={selectedProfession!}
          />
        )}
        
        {currentStep === 3 && (
          <OnboardingComplete
            profession={selectedProfession!}
            experienceLevel={selectedExperience!}
            onComplete={handleComplete}
            onBack={handleBack}
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}
