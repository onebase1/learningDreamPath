"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

interface CourseIntent {
  courseId: string;
  courseTitle: string;
  timestamp: number;
}

export function CourseIntentHandler() {
  const router = useRouter();

  useEffect(() => {
    // Check for stored course intent
    const storedIntent = localStorage.getItem('courseIntent');
    
    if (storedIntent) {
      try {
        const courseIntent: CourseIntent = JSON.parse(storedIntent);
        
        // Check if the intent is not too old (within 24 hours)
        const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
        
        if (courseIntent.timestamp > twentyFourHoursAgo) {
          // Clear the intent from localStorage
          localStorage.removeItem('courseIntent');
          
          // Show welcome message
          toast.success(`Welcome! Redirecting you to ${courseIntent.courseTitle}...`);
          
          // Redirect to the intended course after a short delay
          setTimeout(() => {
            router.push(`/courses/${courseIntent.courseId}`);
          }, 2000);
        } else {
          // Intent is too old, just clear it
          localStorage.removeItem('courseIntent');
        }
      } catch (error) {
        // Invalid JSON, clear it
        localStorage.removeItem('courseIntent');
      }
    }
  }, [router]);

  // This component doesn't render anything
  return null;
}
