import { Metadata } from 'next'
// import { db } from "@/lib/db"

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
import Pricing from "../_components/Pricing"
import Hero from '../_components/Hero'
import CourseShowcase from "./_components/course-showcase"

async function getFeaturedCourses() {
  // Return mock data for testing when database is not available
  return [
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
}




const siteMap = {
  about: [
    { title: 'About Us', href: '/about' },
    { title: 'Testimonials', href: '/testimonials' },
    { title: 'Contact', href: '/contact' },
    { title: 'FAQ', href: '/faq' }
  ],
  courses: [
    { title: 'OET for Doctors', href: '/courses/doctors' },
    { title: 'OET for Nurses', href: '/courses/nurses' },
    { title: 'OET for Pharmacists', href: '/courses/pharmacists' },
    { title: 'OET for Physiotherapists', href: '/courses/physiotherapists' }
  ],
  legal: [
    { title: 'Terms & Conditions', href: '/legal/terms' },
    { title: 'Privacy Policy', href: '/legal/privacy-policy' },
    { title: 'User Guidelines', href: '/legal/guidelines' },
    { title: 'Refund Policy', href: '/legal/refund' }
  ],
  support: [
    { title: 'Help Center', href: '/help' },
    { title: 'Student Portal', href: '/dashboard' },
    { title: 'Become a Tutor', href: '/become-a-tutor' },
    { title: 'Partner Program', href: '/partners' }
  ]
}

export default async function LandingPage() {
  const featuredCourses = await getFeaturedCourses();

  return (
    // Main background is now the darker indigo
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <CourseShowcase courses={featuredCourses} />
      <Features />
      {/* <Pricing /> */}
      <BecomeATutor />
      <FAQ />
      <ContactUs />
      <Footer siteMap={siteMap} />
    </div>
  )
}