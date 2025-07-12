"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, CheckCircle, Loader2 } from "lucide-react";
import { Profession, ExperienceLevel } from "./OnboardingFlow";

interface OnboardingCompleteProps {
  profession: Profession;
  experienceLevel: ExperienceLevel;
  onComplete: () => void;
  onBack: () => void;
  isLoading: boolean;
}

const professionDisplayNames = {
  nursing: "Nursing",
  medicine: "Medicine", 
  veterinary: "Veterinary",
  pharmacy: "Pharmacy",
  physiotherapy: "Physiotherapy",
};

const experienceDisplayNames = {
  beginner: "Beginner (0-2 years)",
  intermediate: "Intermediate (2-5 years)",
  advanced: "Advanced (5+ years)",
};

const professionBenefits = {
  nursing: [
    "Nursing-specific patient care scenarios",
    "Professional nursing communication",
    "Nursing documentation and reports",
    "Patient interaction simulations"
  ],
  medicine: [
    "Medical case studies and diagnoses",
    "Doctor-patient consultation practice",
    "Medical report writing",
    "Clinical documentation training"
  ],
  veterinary: [
    "Veterinary case studies",
    "Animal owner communication",
    "Veterinary reports and documentation",
    "Clinical veterinary scenarios"
  ],
  pharmacy: [
    "Pharmaceutical consultations",
    "Medication counseling scenarios",
    "Pharmacy documentation",
    "Patient medication education"
  ],
  physiotherapy: [
    "Physical therapy assessments",
    "Patient rehabilitation scenarios",
    "Treatment plan documentation",
    "Patient progress reporting"
  ],
};

export default function OnboardingComplete({
  profession,
  experienceLevel,
  onComplete,
  onBack,
  isLoading
}: OnboardingCompleteProps) {
  return (
    <div className="max-w-3xl mx-auto">
      {/* Back button */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={onBack}
          disabled={isLoading}
          className="text-gray-600 hover:text-gray-800"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to experience level
        </Button>
      </div>

      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Perfect! You're all set! 🎉
        </h1>
        
        <p className="text-xl text-gray-600 mb-6">
          Your personalized OET preparation experience is ready
        </p>
      </div>

      {/* Summary card */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
          Your Profile Summary
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="text-center p-4 bg-indigo-50 rounded-lg">
            <h3 className="font-semibold text-indigo-800 mb-2">Profession</h3>
            <p className="text-lg text-indigo-600">{professionDisplayNames[profession]}</p>
          </div>
          
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-800 mb-2">Experience Level</h3>
            <p className="text-lg text-blue-600">{experienceDisplayNames[experienceLevel]}</p>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6">
          <h3 className="font-semibold text-gray-800 mb-4 text-center">
            What you'll get access to:
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {professionBenefits[profession].map((benefit, index) => (
              <div key={index} className="flex items-center text-sm text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3 flex-shrink-0" />
                {benefit}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="text-center">
        <Button
          onClick={onComplete}
          disabled={isLoading}
          size="lg"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-12 py-4 text-lg font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Setting up your account...
            </>
          ) : (
            "Complete Setup & Start Learning"
          )}
        </Button>
        
        <p className="text-sm text-gray-500 mt-4">
          You'll be redirected to your personalized dashboard
        </p>
      </div>
    </div>
  );
}
