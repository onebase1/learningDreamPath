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
  const stats = [
    {
      icon: BookOpen,
      color: "bg-blue-500",
      text: `${totalCourses} courses available`,
      delay: "0ms"
    },
    {
      icon: Users,
      color: "bg-green-500",
      text: `${totalProfessions} healthcare professions`,
      delay: "100ms"
    },
    {
      icon: Target,
      color: "bg-purple-500",
      text: "Mock exams & practice tests",
      delay: "200ms"
    }
  ];

  return (
    <div className="flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-6 lg:gap-8 text-sm lg:text-base text-gray-600">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <div
            key={index}
            className="flex items-center gap-3 animate-in fade-in slide-in-from-bottom duration-500"
            style={{ animationDelay: stat.delay }}
          >
            <div className={`w-8 h-8 lg:w-10 lg:h-10 ${stat.color} rounded-lg flex items-center justify-center shadow-sm transition-transform hover:scale-110 duration-200`}>
              <Icon className="w-4 h-4 lg:w-5 lg:h-5 text-white" />
            </div>
            <span className="font-medium whitespace-nowrap">{stat.text}</span>
          </div>
        );
      })}
    </div>
  );
};
