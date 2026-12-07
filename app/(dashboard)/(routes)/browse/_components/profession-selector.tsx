"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  Users, 
  Stethoscope, 
  Heart, 
  PawPrint,
  BookOpen,
  UserCheck,
  Activity,
  Shield
} from "lucide-react";

interface ProfessionSelectorProps {
  selectedProfession: string;
  professionStats: {
    all: number;
    nursing: number;
    medicine: number;
    veterinary: number;
  };
}

const professionData = [
  {
    id: "all",
    name: "All Professions",
    icon: Users,
    description: "Browse all available OET courses across healthcare professions",
    color: "bg-blue-50 border-blue-200 hover:bg-blue-100",
    iconColor: "text-blue-600",
    selectedColor: "bg-blue-100 border-blue-400"
  },
  {
    id: "nursing",
    name: "Nursing",
    icon: Heart,
    description: "Healthcare scenarios focused on patient care, medication administration, and clinical procedures",
    color: "bg-pink-50 border-pink-200 hover:bg-pink-100",
    iconColor: "text-pink-600",
    selectedColor: "bg-pink-100 border-pink-400"
  },
  {
    id: "medicine",
    name: "Medicine",
    icon: Stethoscope,
    description: "Medical practice scenarios including diagnosis, treatment planning, and patient consultation",
    color: "bg-green-50 border-green-200 hover:bg-green-100",
    iconColor: "text-green-600",
    selectedColor: "bg-green-100 border-green-400"
  },
  {
    id: "veterinary",
    name: "Veterinary",
    icon: PawPrint,
    description: "Animal healthcare scenarios covering diagnosis, treatment, and pet owner communication",
    color: "bg-orange-50 border-orange-200 hover:bg-orange-100",
    iconColor: "text-orange-600",
    selectedColor: "bg-orange-100 border-orange-400"
  }
];

export const ProfessionSelector = ({ 
  selectedProfession, 
  professionStats 
}: ProfessionSelectorProps) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleProfessionSelect = (professionId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (professionId === "all") {
      params.delete("profession");
    } else {
      params.set("profession", professionId);
    }
    
    // Clear category filter when changing profession
    params.delete("categoryId");
    
    router.push(`/browse?${params.toString()}`);
  };

  return (
    <div className="mb-8 w-full">
      <h2 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-6 text-center">
        Choose Your Profession
      </h2>

      <div className="w-full px-4 lg:px-6 xl:px-8 2xl:px-12">
        <div className="flex flex-col sm:flex-row gap-4 lg:gap-6 w-full items-stretch">
          {professionData.map((profession, index) => {
            const isSelected = selectedProfession === profession.id;
            const courseCount = professionStats[profession.id as keyof typeof professionStats] || 0;
            const Icon = profession.icon;

            return (
              <div
                key={profession.id}
                onClick={() => handleProfessionSelect(profession.id)}
                className={cn(
                  "relative p-6 lg:p-8 rounded-xl border-2 cursor-pointer transition-all duration-300 ease-out transform hover:scale-105 hover:shadow-xl",
                  "animate-in fade-in slide-in-from-bottom-4",
                  isSelected ? profession.selectedColor : profession.color,
                  "group min-h-[240px] sm:min-h-[280px] lg:min-h-[320px] flex flex-col justify-between flex-1",
                  "hover:-translate-y-2 active:scale-95"
                )}
                style={{
                  animationDelay: `${index * 100}ms`,
                  animationFillMode: 'both'
                }}
              >
                {/* Selection indicator */}
                {isSelected && (
                  <div className="absolute -top-3 -right-3 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg animate-in zoom-in duration-300">
                    <UserCheck className="w-5 h-5 text-white" />
                  </div>
                )}

                {/* Content container */}
                <div className="flex flex-col h-full">
                  {/* Icon */}
                  <div className="flex justify-center mb-4">
                    <div className={cn(
                      "w-20 h-20 lg:w-24 lg:h-24 rounded-full flex items-center justify-center transition-all duration-300",
                      isSelected ? "bg-white shadow-lg scale-110 animate-pulse-glow" : "bg-white/70 group-hover:bg-white group-hover:shadow-md",
                      "group-hover:scale-110 group-hover:animate-float"
                    )}>
                      <Icon className={cn("w-10 h-10 lg:w-12 lg:h-12 transition-all duration-300", profession.iconColor)} />
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-xl lg:text-2xl font-bold text-gray-900 text-center mb-3 transition-colors duration-300">
                    {profession.name}
                  </h3>

                  {/* Description */}
                  <p className="text-sm lg:text-base text-gray-600 text-center mb-4 leading-relaxed flex-grow transition-colors duration-300">
                    {profession.description}
                  </p>

                  {/* Course count */}
                  <div className="flex items-center justify-center gap-2 text-sm lg:text-base text-gray-500 mt-auto">
                    <BookOpen className="w-4 h-4 lg:w-5 lg:h-5" />
                    <span className="font-medium">{courseCount} courses</span>
                  </div>
                </div>

                {/* Hover effect overlay */}
                <div className="absolute inset-0 rounded-xl bg-gradient-to-t from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300" />

                {/* Animated border effect */}
                <div className={cn(
                  "absolute inset-0 rounded-xl border-2 transition-all duration-300",
                  isSelected ? "border-blue-400 shadow-lg" : "border-transparent group-hover:border-gray-300"
                )} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected profession info */}
      {selectedProfession !== "all" && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="max-w-4xl mx-auto px-4">
            <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Activity className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="flex-grow">
                  <h4 className="text-lg font-semibold text-blue-900 mb-2">
                    Viewing {selectedProfession.charAt(0).toUpperCase() + selectedProfession.slice(1)} Courses
                  </h4>
                  <p className="text-blue-700 leading-relaxed">
                    Courses are tailored specifically for {selectedProfession} professionals with relevant scenarios and terminology.
                    You&apos;ll find content that matches your daily practice and professional requirements.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
