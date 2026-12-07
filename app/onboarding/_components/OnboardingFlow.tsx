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
  const [isLoading, setIsLoading] = useState(false);

  const totalSteps = 2; // Simplified: Profession selection + Confirmation

  const handleProfessionSelect = (profession: Profession) => {
    setSelectedProfession(profession);
    setCurrentStep(2);
  };

  const handleComplete = async () => {
    if (!selectedProfession) {
      console.error("No profession selected");
      return;
    }

    setIsLoading(true);
    console.log("Starting onboarding completion for:", selectedProfession);

    try {
      const requestBody = {
        userId,
        profession: selectedProfession,
        experienceLevel: "standard", // OET is single level
      };

      console.log("Sending request:", requestBody);

      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const responseData = await response.json();
      console.log("API Response:", responseData);

      if (response.ok) {
        console.log("Onboarding completed successfully, redirecting to browse page");
        toast.success("Onboarding completed! Redirecting to your courses...");

        // Show completion step briefly, then redirect to profession-specific browse page
        setTimeout(() => {
          router.push(`/browse?profession=${selectedProfession}`);
        }, 2000);
      } else {
        console.error("API Error:", responseData);
        throw new Error(responseData.error || "Failed to complete onboarding");
      }
    } catch (error) {
      console.error("Onboarding error:", error);
      toast.error("Failed to complete onboarding. Please try again.");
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
