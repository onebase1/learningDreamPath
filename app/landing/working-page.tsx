import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'DreamPath - OET Practice Tests & Mock Exams',
  description: 'Online OET practice tests and mock exams for healthcare professionals',
}

import BecomeATutor from "../_components/BecomeATutor"
import ContactUs from "../_components/ContactUs"
import FAQ from "../_components/FAQ"
import Features from "../_components/Features"
import Footer from "../_components/Footer"
import Navbar from "../_components/Navbar"
import Hero from '../_components/Hero'

// Mock course data for testing
const mockCourses = [
  {
    id: "mock-1",
    title: "OET Reading Part A - Medical Texts",
    description: "Master medical text comprehension with expert guidance",
    imageUrl: null,
    category: { id: "cat-1", name: "Reading Part A" },
    chapters: [
      { id: "ch-1", title: "Introduction to Medical Texts", position: 1 },
      { id: "ch-2", title: "Practice Exercise 1", position: 2 }
    ]
  },
  {
    id: "mock-2", 
    title: "OET Listening - Healthcare Scenarios",
    description: "Improve your listening skills with real healthcare scenarios",
    imageUrl: null,
    category: { id: "cat-2", name: "Listening" },
    chapters: [
      { id: "ch-3", title: "Basic Listening Skills", position: 1 },
      { id: "ch-4", title: "Patient Consultations", position: 2 }
    ]
  },
  {
    id: "mock-3",
    title: "OET Writing - Professional Letters",
    description: "Learn to write professional healthcare letters",
    imageUrl: null,
    category: { id: "cat-3", name: "Writing" },
    chapters: [
      { id: "ch-5", title: "Letter Structure", position: 1 },
      { id: "ch-6", title: "Professional Tone", position: 2 }
    ]
  }
];

// Simple course showcase component for testing
function SimpleCourseShowcase() {
  return (
    <section id="courses" className="py-20 px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Try Our Courses Free
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get started with 2 free lessons from each course. Experience our expert-designed OET preparation materials before committing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {mockCourses.map((course) => (
            <div key={course.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="aspect-video bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                <div className="text-indigo-400 text-6xl">📚</div>
              </div>
              
              <div className="p-6">
                <h3 className="font-bold text-lg text-gray-900 mb-2">
                  {course.title}
                </h3>
                
                <p className="text-gray-600 text-sm mb-4">
                  {course.description}
                </p>

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center text-sm text-gray-500">
                    <span>📖 {course.chapters.length} lessons</span>
                  </div>
                  <div className="text-sm font-semibold text-emerald-600">
                    2 free lessons
                  </div>
                </div>

                <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
                  Try Free
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600 mb-4">
            Ready for full access to all courses and features?
          </p>
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-8 py-3 rounded-lg transition-colors duration-200">
            Sign Up Now
          </button>
        </div>
      </div>
    </section>
  );
}

const siteMap = [
  {
    title: "Product",
    links: [
      { name: "Features", href: "#features" },
      { name: "Pricing", href: "#pricing" },
      { name: "FAQ", href: "#faq" }
    ]
  },
  {
    title: "Company",
    links: [
      { name: "About", href: "/about" },
      { name: "Contact", href: "/contact" },
      { name: "Careers", href: "/careers" }
    ]
  }
];

export default function WorkingLandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <SimpleCourseShowcase />
      <Features />
      <BecomeATutor />
      <FAQ />
      <ContactUs />
      <Footer siteMap={siteMap} />
    </div>
  )
}
