import { BookOpen, Users, Target } from "lucide-react";

interface StatsBannerProps {
  totalCourses: number;
  totalProfessions: number;
  mockExams: boolean;
}

export const StatsBanner = ({ 
  totalCourses, 
  totalProfessions, 
  mockExams 
}: StatsBannerProps) => {
  return (
    <div className="flex justify-center items-center gap-8 text-sm text-gray-500 mb-8">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 bg-blue-500 rounded flex items-center justify-center">
          <BookOpen className="w-2.5 h-2.5 text-white" />
        </div>
        <span>{totalCourses} courses available</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 bg-green-500 rounded flex items-center justify-center">
          <Users className="w-2.5 h-2.5 text-white" />
        </div>
        <span>{totalProfessions} healthcare professions</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 bg-purple-500 rounded flex items-center justify-center">
          <Target className="w-2.5 h-2.5 text-white" />
        </div>
        <span>Mock exams & practice tests</span>
      </div>
    </div>
  );
};
