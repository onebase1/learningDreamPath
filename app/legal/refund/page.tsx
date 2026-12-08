import { Metadata } from 'next'
import { Card } from "@/components/ui/card"
import { AlertTriangle, ChevronLeft } from "lucide-react"
import Link from "next/link"

export const metadata: Metadata = {
  title: 'Refund Policy | DreamPath',
  description: 'Refund policy and billing enquiry information for DreamPath learning management system',
}

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Banner */}
      <div className="bg-indigo-950 text-white">
        <div className="container mx-auto py-8 px-4">
          <div className="flex items-center space-x-4 mb-4">
            <Link
              href="/landing"
              className="inline-flex items-center text-sm text-blue-200 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back to Home
            </Link>
          </div>
          <h1 className="text-3xl font-bold">Refund Policy</h1>
          <p className="text-blue-200 mt-2">Status: Draft &mdash; Pending Owner Review</p>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <Card className="p-6 border-yellow-300 bg-yellow-50 shadow-sm mb-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-700 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-lg font-semibold text-yellow-900 mb-1">
                  Draft &mdash; Pending Owner Review
                </h2>
                <p className="text-yellow-800 text-sm">
                  This Refund Policy is currently a draft awaiting final owner review. For any billing enquiries, please contact{' '}
                  <a
                    href="mailto:support@dreampathlearning.com"
                    className="underline font-medium hover:text-yellow-950"
                  >
                    support@dreampathlearning.com
                  </a>
                  .
                </p>
              </div>
            </div>
          </Card>

          <div className="prose prose-lg max-w-none">
            <section id="digital-products">
              <h2 className="text-2xl font-bold text-indigo-950">1. Digital Educational Products &amp; Immediate Access</h2>
              <Card className="my-6 p-6 border-blue-100 shadow-sm space-y-3">
                <p className="text-gray-700">
                  As DreamPath Learning is a digital educational product, we generally cannot offer refunds once you have accessed the course materials.
                </p>
                <p className="text-gray-700 text-sm bg-yellow-50 border border-yellow-200 rounded p-3">
                  <strong>[Draft &mdash; For Owner / Legal Review]:</strong> When purchasing a one-time Exam Pass at checkout, you are asked to expressly consent to immediate digital access and acknowledge that you lose your 14-day statutory right to cancel under the UK Consumer Contracts (Information, Cancellation and Additional Charges) Regulations 2013 once digital access begins. Nothing in this policy affects your statutory rights if digital content is faulty.
                </p>
              </Card>
            </section>

            <section id="try-before-upgrading">
              <h2 className="text-2xl font-bold text-indigo-950 mt-8">2. Trying the Platform Before Upgrading</h2>
              <Card className="my-6 p-6 border-blue-100 shadow-sm">
                <p className="text-gray-700">
                  We recommend starting with our Free tier / free trial or individual modules to ensure the platform meets your needs before upgrading.
                </p>
              </Card>
            </section>

            <section id="billing-enquiries">
              <h2 className="text-2xl font-bold text-indigo-950 mt-8">3. Billing Enquiries &amp; Contact Information</h2>
              <Card className="my-6 p-6 border-blue-100 shadow-sm">
                <p className="text-gray-700 mb-4">
                  If you have any questions regarding billing or your account, please contact us using the details below:
                </p>
                <div className="text-gray-700 space-y-1">
                  <p className="font-semibold text-indigo-950">Dreampath Ltd</p>
                  <p>Company Number: 15237404</p>
                  <p>72 Newholme Estate</p>
                  <p>Wingate, Durham TS28 5EN</p>
                  <p>
                    Email:{' '}
                    <a
                      href="mailto:support@dreampathlearning.com"
                      className="text-indigo-700 hover:text-indigo-900 underline"
                    >
                      support@dreampathlearning.com
                    </a>
                  </p>
                </div>
              </Card>
            </section>
          </div>

          {/* Footer */}
          <div className="mt-8 pt-8 border-t border-gray-200">
            <div className="text-center text-gray-500 text-sm">
              <p>© {new Date().getFullYear()} Dreampath Ltd. All rights reserved.</p>
              <div className="mt-2 space-x-4">
                <Link href="/legal/privacy-policy" className="hover:text-indigo-600">
                  Privacy Policy
                </Link>
                <Link href="/legal/terms" className="hover:text-indigo-600">
                  Terms of Service
                </Link>
                <Link href="/legal/guidelines" className="hover:text-indigo-600">
                  User Guidelines
                </Link>
                <Link href="/legal/refund" className="hover:text-indigo-600">
                  Refund Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
