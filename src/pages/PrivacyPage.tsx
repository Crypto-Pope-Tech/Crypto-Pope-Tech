import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function PrivacyPage() {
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
          <h1 className="text-lg font-semibold">Privacy Policy</h1>
        </div>
      </header>

      <div className="px-4 py-6 max-w-3xl mx-auto prose prose-invert">
        <h1>Privacy Policy</h1>
        <p className="text-muted-foreground">Last updated: February 2024</p>

        <h2>1. Introduction</h2>
        <p>Crypto Pope ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our cryptocurrency trading platform.</p>

        <h2>2. Information We Collect</h2>
        <h3>Personal Information</h3>
        <ul>
          <li>Email address</li>
          <li>Display name</li>
          <li>Profile information</li>
          <li>KYC documentation (when required)</li>
        </ul>

        <h3>Financial Information</h3>
        <ul>
          <li>Transaction history</li>
          <li>Portfolio holdings</li>
          <li>Wallet addresses</li>
          <li>Trading activity</li>
        </ul>

        <h3>Technical Information</h3>
        <ul>
          <li>Device information</li>
          <li>IP address</li>
          <li>Browser type</li>
          <li>Usage data</li>
        </ul>

        <h2>3. How We Use Your Information</h2>
        <p>We use your information to:</p>
        <ul>
          <li>Provide and maintain our services</li>
          <li>Process transactions</li>
          <li>Send notifications and alerts</li>
          <li>Improve our platform</li>
          <li>Comply with legal obligations</li>
          <li>Detect and prevent fraud</li>
        </ul>

        <h2>4. Data Security</h2>
        <p>We implement industry-standard security measures including:</p>
        <ul>
          <li>End-to-end encryption</li>
          <li>Secure data storage</li>
          <li>Regular security audits</li>
          <li>Two-factor authentication</li>
          <li>Transaction PIN protection</li>
        </ul>

        <h2>5. Data Sharing</h2>
        <p>We do not sell your personal information. We may share data with:</p>
        <ul>
          <li>Service providers who assist our operations</li>
          <li>Legal authorities when required by law</li>
          <li>Partners for regulatory compliance</li>
        </ul>

        <h2>6. Your Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li>Access your personal data</li>
          <li>Request data correction</li>
          <li>Request data deletion</li>
          <li>Opt-out of marketing communications</li>
          <li>Export your data</li>
        </ul>

        <h2>7. Cookies</h2>
        <p>We use cookies and similar technologies to enhance your experience, analyze usage, and personalize content. You can manage cookie preferences through your browser settings.</p>

        <h2>8. Children's Privacy</h2>
        <p>Our services are not intended for users under 18 years of age. We do not knowingly collect information from minors.</p>

        <h2>9. International Transfers</h2>
        <p>Your data may be transferred to and processed in countries outside your jurisdiction. We ensure appropriate safeguards are in place for such transfers.</p>

        <h2>10. Changes to This Policy</h2>
        <p>We may update this Privacy Policy periodically. We will notify you of significant changes through the Platform or via email.</p>

        <h2>11. Contact Us</h2>
        <p>For privacy-related inquiries, contact us at privacy@cryptopope.app</p>
      </div>
    </div>
  );
}
