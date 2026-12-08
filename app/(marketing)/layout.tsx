import Navbar from '@/app/_components/Navbar'
import Footer from '../_components/Footer'

const siteMap = {
  about: [
    { title: 'About Us', href: '/about' },
    { title: 'Testimonials', href: '/testimonials' },
    { title: 'Contact', href: '/contact' },
    { title: 'FAQ', href: '/faq' },
  ],
  courses: [
    { title: 'All Courses', href: '/search' },
    { title: 'Plans & Pricing', href: '/subscription' },
  ],
  legal: [
    { title: 'Terms & Conditions', href: '/legal/terms' },
    { title: 'Privacy Policy', href: '/legal/privacy-policy' },
    { title: 'User Guidelines', href: '/legal/guidelines' },
    { title: 'Refund Policy', href: '/legal/refund' },
  ],
  support: [
    { title: 'Help Center', href: '/help' },
    { title: 'Student Portal', href: '/' },
    { title: 'Become a Tutor', href: '/become-a-tutor' },
    { title: 'Partner Program', href: '/partners' },
  ]
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-customGray">
      <Navbar />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto p-6">
          <div className="bg-white rounded-lg shadow-sm">
            {children}
          </div>
        </div>
      </main>
      <Footer siteMap={siteMap} />
    </div>
  )
}
