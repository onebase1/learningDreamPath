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
export default function OnboardingFlow({ userId }: OnboardingFlowProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedProfession, setSelectedProfession] = useState<Profession | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const totalSteps = 2; // Simplified: Profession selection + Confirmation

  const handleProfessionSelect = (profession: Profession) => {
    setSelectedProfession(profession);
    setCurrentStep(2);
  };

  const handleComplete = async () => {
    if (!selectedProfession) return;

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
          experienceLevel: "standard", // OET is single level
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
          <OnboardingComplete
            profession={selectedProfession!}
            onComplete={handleComplete}
            onBack={handleBack}
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  );
}
