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
    <div className="mb-8">
      <h2 className="text-2xl font-semibold text-gray-900 mb-6 text-center">
        Choose Your Profession
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
        {professionData.map((profession) => {
          const isSelected = selectedProfession === profession.id;
          const courseCount = professionStats[profession.id as keyof typeof professionStats] || 0;
          const Icon = profession.icon;
          
          return (
            <div
              key={profession.id}
              onClick={() => handleProfessionSelect(profession.id)}
              className={cn(
                "relative p-6 rounded-lg border-2 cursor-pointer transition-all duration-200 transform hover:scale-105",
                isSelected ? profession.selectedColor : profession.color,
                "group"
              )}
            >
              {/* Selection indicator */}
              {isSelected && (
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                  <UserCheck className="w-4 h-4 text-white" />
                </div>
              )}
              
              {/* Icon */}
              <div className="flex justify-center mb-4">
                <div className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center",
                  isSelected ? "bg-white shadow-md" : "bg-white/50"
                )}>
                  <Icon className={cn("w-8 h-8", profession.iconColor)} />
                </div>
              </div>
              
              {/* Title */}
              <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
                {profession.name}
              </h3>
              
              {/* Description */}
              <p className="text-sm text-gray-600 text-center mb-4 leading-relaxed">
                {profession.description}
              </p>
              
              {/* Course count */}
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                <BookOpen className="w-4 h-4" />
                <span>{courseCount} courses</span>
              </div>
              
              {/* Hover effect */}
              <div className="absolute inset-0 rounded-lg bg-gradient-to-t from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </div>
          );
        })}
      </div>
      
      {/* Selected profession info */}
      {selectedProfession !== "all" && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200 max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <Activity className="w-5 h-5 text-blue-600" />
            <div>
              <h4 className="font-medium text-blue-900">
                Viewing {selectedProfession.charAt(0).toUpperCase() + selectedProfession.slice(1)} Courses
              </h4>
              <p className="text-sm text-blue-700">
                Courses are tailored specifically for {selectedProfession} professionals with relevant scenarios and terminology.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
