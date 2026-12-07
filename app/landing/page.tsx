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
// Course showcase removed - will be replaced with profession-based onboarding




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
  return (
    // Main background is now the darker indigo
    <div className="min-h-screen">
      <Navbar />
      <Hero />

      {/* Profession-based course preview section */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Professional Healthcare English Training
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Specialized OET preparation courses designed for healthcare professionals.
            Choose your profession to access targeted training materials.
          </p>
          <div className="bg-white rounded-lg p-8 shadow-lg">
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">
              Coming Soon: Profession-Based Learning
            </h3>
            <p className="text-gray-600 mb-6">
              We&apos;re preparing specialized courses for different healthcare professions:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-800">Nursing</h4>
                <p className="text-sm text-blue-600">Specialized content for nursing professionals</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-green-800">Medicine</h4>
                <p className="text-sm text-green-600">Targeted training for medical doctors</p>
              </div>
            </div>
            <p className="text-sm text-gray-500">
              Sign up now to be notified when profession-specific courses are available.
            </p>
          </div>
        </div>
      </section>

      <Features />
      {/* <Pricing /> */}
      <BecomeATutor />
      <FAQ />
      <ContactUs />
      <Footer siteMap={siteMap} />
    </div>
  )
}