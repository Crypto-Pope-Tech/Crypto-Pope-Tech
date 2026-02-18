import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function TermsPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center gap-4 px-4 h-14">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Terms of Service</h1>
        </div>
      </header>

      <div className="px-4 py-6 max-w-3xl mx-auto prose prose-invert">
        <h1>Terms of Service</h1>
        <p className="text-muted-foreground">Last updated: February 2024</p>

        <h2>1. Acceptance of Terms</h2>
        <p>By accessing and using Crypto Pope ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Platform.</p>

        <h2>2. Description of Services</h2>
        <p>Crypto Pope provides a cryptocurrency trading and portfolio management platform that includes:</p>
        <ul>
          <li>Cryptocurrency trading services</li>
          <li>Portfolio tracking and management</li>
          <li>Earn features with daily yield rewards</li>
          <li>Copy trading functionality</li>
          <li>Social trading features</li>
        </ul>

        <h2>3. Eligibility</h2>
        <p>You must be at least 18 years old and have the legal capacity to enter into a binding agreement to use our services. By using Crypto Pope, you represent and warrant that you meet these requirements.</p>

        <h2>4. Account Registration</h2>
        <p>To use certain features, you must register for an account. You agree to:</p>
        <ul>
          <li>Provide accurate and complete information</li>
          <li>Maintain the security of your account credentials</li>
          <li>Notify us immediately of any unauthorized access</li>
          <li>Accept responsibility for all activities under your account</li>
        </ul>

        <h2>5. Trading Risks</h2>
        <p>Cryptocurrency trading involves substantial risk of loss. You acknowledge that:</p>
        <ul>
          <li>Cryptocurrency markets are highly volatile</li>
          <li>Past performance does not guarantee future results</li>
          <li>You may lose some or all of your invested capital</li>
          <li>You are solely responsible for your trading decisions</li>
        </ul>

        <h2>6. Earn Feature</h2>
        <p>The Earn feature provides daily yield rewards on held cryptocurrency. Terms:</p>
        <ul>
          <li>Yields are subject to change without notice</li>
          <li>Platform retains a portion of yields for operational costs</li>
          <li>Minimum holding periods may apply</li>
          <li>Withdrawals may be subject to processing times</li>
        </ul>

        <h2>7. Prohibited Activities</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Platform for illegal purposes</li>
          <li>Engage in market manipulation</li>
          <li>Attempt to gain unauthorized access</li>
          <li>Interfere with Platform operations</li>
          <li>Violate any applicable laws or regulations</li>
        </ul>

        <h2>8. Intellectual Property</h2>
        <p>All content, features, and functionality of Crypto Pope are owned by us and protected by intellectual property laws. You may not copy, modify, or distribute our content without permission.</p>

        <h2>9. Limitation of Liability</h2>
        <p>To the maximum extent permitted by law, Crypto Pope shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.</p>

        <h2>10. Modifications</h2>
        <p>We reserve the right to modify these Terms at any time. Continued use of the Platform after changes constitutes acceptance of the new terms.</p>

        <h2>11. Contact</h2>
        <p>For questions about these Terms, contact us at support@cryptopope.app</p>
      </div>
    </div>
  );
}
