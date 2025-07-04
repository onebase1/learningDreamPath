import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'DreamPath - Test Landing Page',
  description: 'Test landing page for debugging',
}

export default function TestLandingPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Test Landing Page
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            This is a test page to verify the basic functionality works.
          </p>
          
          <div className="bg-white rounded-xl shadow-lg p-8 max-w-md mx-auto">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Course Showcase Test
            </h2>
            <p className="text-gray-600 mb-6">
              The course showcase component would appear here.
            </p>
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
              Try Free Courses
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
