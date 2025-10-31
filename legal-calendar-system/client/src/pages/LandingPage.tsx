import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import ComingSoon from "@/components/ComingSoon";

// Set to true to show "Coming Soon" page, false to show full landing page
const SHOW_COMING_SOON = true;

export default function LandingPage() {
  const [, setLocation] = useLocation();

  // Show Coming Soon page if enabled
  if (SHOW_COMING_SOON) {
    return <ComingSoon />;
  }

  const handleGetStarted = () => {
    setLocation("/select-plan");
  };

  const handleLogin = () => {
    // Redirect to custom branded login page
    setLocation("/login");
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="sticky top-0 bg-white/98 backdrop-blur-xl border-b border-slate-200 z-50 py-6">
        <div className="max-w-7xl mx-auto px-12 flex justify-between items-center">
          <img 
            src="/landing/logo.png" 
            alt="Advocate Box" 
            className="h-[120px] hover:scale-105 transition-transform cursor-pointer"
          />
          <div className="flex items-center gap-12">
            <a href="#features" className="text-slate-600 hover:text-blue-700 font-semibold text-lg transition-colors">Features</a>
            <a href="#pricing" className="text-slate-600 hover:text-blue-700 font-semibold text-lg transition-colors">Pricing</a>
            <a href="#about" className="text-slate-600 hover:text-blue-700 font-semibold text-lg transition-colors">About</a>
            <Button 
              onClick={handleLogin}
              variant="outline"
              className="border-2 border-blue-700 text-blue-700 hover:bg-blue-700 hover:text-white font-bold px-8 py-6 text-lg"
            >
              Login
            </Button>
            <Button 
              onClick={handleGetStarted}
              className="bg-gradient-to-r from-blue-700 to-blue-900 text-white hover:shadow-2xl hover:-translate-y-1 transition-all font-bold px-8 py-6 text-lg"
            >
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 py-32 px-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSIxIiBmaWxsPSIjZmZmZmZmIiBvcGFjaXR5PSIwLjA1Ii8+PC9zdmc+')] bg-[length:50px_50px]"></div>
        
        <div className="max-w-7xl mx-auto grid grid-cols-2 gap-20 items-center relative z-10">
          <div>
            <h1 className="text-7xl font-black mb-8 leading-tight">
              <span className="text-white">Transform Your </span>
              <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">Legal Practice</span>
              <span className="text-white"> Today</span>
            </h1>
            <p className="text-2xl text-slate-300 mb-12 leading-relaxed">
              The all-in-one platform that empowers law firms to manage cases, collaborate seamlessly, and deliver exceptional client experiences.
            </p>
            <div className="flex gap-6">
              <Button 
                onClick={handleGetStarted}
                size="lg"
                className="bg-gradient-to-r from-blue-700 to-blue-900 text-white hover:shadow-2xl hover:-translate-y-1 transition-all font-bold px-10 py-7 text-xl"
              >
                Start Free Trial →
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-2 border-white text-white hover:bg-white hover:text-slate-900 font-bold px-10 py-7 text-xl"
              >
                Watch Demo
              </Button>
            </div>
          </div>
          
          <div className="perspective-[1500px]">
            <img 
              src="/landing/dashboard-full.webp" 
              alt="Advocate Box Dashboard" 
              className="w-full rounded-3xl shadow-[0_40px_80px_rgba(0,0,0,0.5)] hover:scale-105 transition-transform duration-500"
              style={{ transform: 'rotateY(-15deg) rotateX(5deg)' }}
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-gradient-to-r from-blue-900 to-blue-700 py-16 px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-4 gap-16 text-center">
          <div>
            <h3 className="text-6xl font-black text-white mb-2">15K+</h3>
            <p className="text-blue-100 text-xl font-semibold">Active Users</p>
          </div>
          <div>
            <h3 className="text-6xl font-black text-white mb-2">750K+</h3>
            <p className="text-blue-100 text-xl font-semibold">Cases Managed</p>
          </div>
          <div>
            <h3 className="text-6xl font-black text-white mb-2">99.9%</h3>
            <p className="text-blue-100 text-xl font-semibold">Uptime</p>
          </div>
          <div>
            <h3 className="text-6xl font-black text-white mb-2">4.9/5</h3>
            <p className="text-blue-100 text-xl font-semibold">User Rating</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-40 px-12 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-24">
            <h2 className="text-6xl font-black text-slate-900 mb-6">Everything You Need in One Platform</h2>
            <p className="text-2xl text-slate-600 max-w-4xl mx-auto">Powerful features designed specifically for modern law firms</p>
          </div>

          {/* Feature 1 */}
          <div className="grid grid-cols-2 gap-24 items-center mb-40">
            <div>
              <h3 className="text-5xl font-extrabold text-slate-900 mb-6">Smart Case Management</h3>
              <p className="text-2xl text-slate-600 mb-8 leading-relaxed">
                Organize and track all your cases in one centralized system. Never lose track of important details again.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  "Track all case details, deadlines, and documents",
                  "Powerful search and filtering capabilities",
                  "Custom case types and workflows",
                  "Real-time collaboration with your team",
                  "Automated reminders and notifications"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-xl text-slate-700">
                    <span className="text-green-500 font-black text-2xl mr-4">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button size="lg" className="bg-blue-700 hover:bg-blue-800 text-white font-bold px-8 py-6 text-lg">
                Learn More
              </Button>
            </div>
            <div className="perspective-[1500px]">
              <img 
                src="/landing/cases-list.webp" 
                alt="Case Management" 
                className="w-full rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform duration-500"
                style={{ transform: 'rotateY(15deg) rotateX(-5deg)' }}
              />
            </div>
          </div>

          {/* Feature 2 */}
          <div className="grid grid-cols-2 gap-24 items-center mb-40">
            <div className="perspective-[1500px] order-1">
              <img 
                src="/landing/calendar-view.webp" 
                alt="Calendar System" 
                className="w-full rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform duration-500"
                style={{ transform: 'rotateY(-15deg) rotateX(-5deg)' }}
              />
            </div>
            <div className="order-2">
              <h3 className="text-5xl font-extrabold text-slate-900 mb-6">Never Miss a Deadline</h3>
              <p className="text-2xl text-slate-600 mb-8 leading-relaxed">
                Intelligent calendar system that keeps you on top of every hearing, meeting, and deadline.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  "Visual calendar with color-coded events",
                  "Automatic deadline calculations",
                  "Smart reminders via email, SMS, and push",
                  "Sync with Google Calendar, Outlook, Apple",
                  "Team calendar view for coordination"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-xl text-slate-700">
                    <span className="text-green-500 font-black text-2xl mr-4">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button size="lg" className="bg-blue-700 hover:bg-blue-800 text-white font-bold px-8 py-6 text-lg">
                Learn More
              </Button>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="grid grid-cols-2 gap-24 items-center">
            <div>
              <h3 className="text-5xl font-extrabold text-slate-900 mb-6">Exceptional Client Service</h3>
              <p className="text-2xl text-slate-600 mb-8 leading-relaxed">
                Build stronger relationships with your clients through better communication and transparency.
              </p>
              <ul className="space-y-4 mb-8">
                {[
                  "Centralized client database",
                  "Secure client portal for 24/7 access",
                  "Document sharing with e-signature",
                  "Automated client communications",
                  "Track all client interactions"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-xl text-slate-700">
                    <span className="text-green-500 font-black text-2xl mr-4">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button size="lg" className="bg-blue-700 hover:bg-blue-800 text-white font-bold px-8 py-6 text-lg">
                Learn More
              </Button>
            </div>
            <div className="perspective-[1500px]">
              <img 
                src="/landing/clients-list.webp" 
                alt="Client Management" 
                className="w-full rounded-3xl shadow-[0_40px_100px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform duration-500"
                style={{ transform: 'rotateY(15deg) rotateX(-5deg)' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Professional Photos Section */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-800 py-32 px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-2 gap-12">
          <div className="relative rounded-3xl overflow-hidden h-[400px] group">
            <img 
              src="/landing/hero-office-1.jpg" 
              alt="Modern Law Office" 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-12">
              <h3 className="text-4xl font-extrabold text-white mb-2">Modern Workspace</h3>
              <p className="text-xl text-slate-200">Built for the future of legal practice</p>
            </div>
          </div>
          <div className="relative rounded-3xl overflow-hidden h-[400px] group">
            <img 
              src="/landing/team-collaboration.jpg" 
              alt="Team Collaboration" 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-12">
              <h3 className="text-4xl font-extrabold text-white mb-2">Team Collaboration</h3>
              <p className="text-xl text-slate-200">Work together seamlessly</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-40 px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-6xl font-black text-slate-900 mb-6">Simple, Transparent Pricing</h2>
            <p className="text-2xl text-slate-600">Choose the perfect plan for your practice. 14-day free trial, no credit card required.</p>
          </div>

          <div className="grid grid-cols-3 gap-8">
            {/* Essential Plan */}
            <div className="bg-white rounded-3xl p-12 border-2 border-slate-200 hover:border-blue-700 hover:-translate-y-2 hover:shadow-2xl transition-all">
              <h3 className="text-3xl font-extrabold text-slate-900 mb-4">Essential</h3>
              <div className="mb-6">
                <span className="text-6xl font-black text-blue-700">$49</span>
                <span className="text-2xl text-slate-600">/mo</span>
              </div>
              <p className="text-lg text-slate-600 mb-8">Perfect for solo practitioners</p>
              <ul className="space-y-4 mb-10">
                {[
                  "Up to 50 active cases",
                  "5 GB secure storage",
                  "Calendar & reminders",
                  "Email support",
                  "Mobile app access",
                  "Basic reporting"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-slate-700">
                    <span className="text-green-500 font-black text-xl mr-3">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                variant="outline" 
                className="w-full border-2 border-blue-700 text-blue-700 hover:bg-blue-700 hover:text-white font-bold py-6 text-lg"
              >
                Start Free Trial
              </Button>
            </div>

            {/* Professional Plan */}
            <div className="bg-gradient-to-br from-blue-50 to-white rounded-3xl p-12 border-2 border-blue-700 hover:-translate-y-2 hover:shadow-2xl transition-all relative scale-105">
              <div className="absolute -top-4 right-8 bg-gradient-to-r from-blue-700 to-blue-900 text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg">
                MOST POPULAR
              </div>
              <h3 className="text-3xl font-extrabold text-slate-900 mb-4">Professional</h3>
              <div className="mb-6">
                <span className="text-6xl font-black text-blue-700">$99</span>
                <span className="text-2xl text-slate-600">/mo</span>
              </div>
              <p className="text-lg text-slate-600 mb-8">For growing law firms</p>
              <ul className="space-y-4 mb-10">
                {[
                  "Unlimited cases",
                  "50 GB secure storage",
                  "Advanced automation",
                  "Priority support",
                  "Client portal",
                  "Team collaboration",
                  "Custom reports",
                  "API access"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-slate-700">
                    <span className="text-green-500 font-black text-xl mr-3">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                className="w-full bg-gradient-to-r from-blue-700 to-blue-900 text-white hover:shadow-2xl font-bold py-6 text-lg"
              >
                Get Started
              </Button>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-white rounded-3xl p-12 border-2 border-slate-200 hover:border-blue-700 hover:-translate-y-2 hover:shadow-2xl transition-all">
              <h3 className="text-3xl font-extrabold text-slate-900 mb-4">Enterprise</h3>
              <div className="mb-6">
                <span className="text-6xl font-black text-blue-700">$199</span>
                <span className="text-2xl text-slate-600">/mo</span>
              </div>
              <p className="text-lg text-slate-600 mb-8">For large organizations</p>
              <ul className="space-y-4 mb-10">
                {[
                  "Everything in Professional",
                  "Unlimited storage",
                  "Dedicated account manager",
                  "24/7 phone support",
                  "Custom integrations",
                  "Advanced security",
                  "White-label option",
                  "SLA guarantee"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center text-slate-700">
                    <span className="text-green-500 font-black text-xl mr-3">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <Button 
                onClick={handleGetStarted}
                variant="outline" 
                className="w-full border-2 border-blue-700 text-blue-700 hover:bg-blue-700 hover:text-white font-bold py-6 text-lg"
              >
                Contact Sales
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-slate-900 to-slate-800 py-32 px-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle,_rgba(59,130,246,0.1)_0%,_transparent_70%)] animate-pulse"></div>
        <div className="relative z-10">
          <h2 className="text-6xl font-black text-white mb-8">Ready to Transform Your Practice?</h2>
          <p className="text-2xl text-slate-300 mb-12 max-w-4xl mx-auto">
            Join thousands of legal professionals who trust Advocate Box to manage their practice efficiently and professionally.
          </p>
          <Button 
            onClick={handleGetStarted}
            size="lg"
            className="bg-gradient-to-r from-blue-700 to-blue-900 text-white hover:shadow-2xl hover:-translate-y-1 transition-all font-bold px-12 py-8 text-2xl"
          >
            Get Started Free →
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-20 px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-4 gap-16 mb-16">
          <div>
            <h4 className="text-white text-xl font-bold mb-6">Advocate Box</h4>
            <p className="leading-relaxed">
              The complete legal practice management solution for modern law firms. Simple, powerful, and built for success.
            </p>
          </div>
          <div>
            <h4 className="text-white text-xl font-bold mb-6">Product</h4>
            <ul className="space-y-3">
              <li><a href="#features" className="hover:text-blue-400 transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-blue-400 transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Security</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Integrations</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white text-xl font-bold mb-6">Company</h4>
            <ul className="space-y-3">
              <li><a href="#about" className="hover:text-blue-400 transition-colors">About</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Contact</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white text-xl font-bold mb-6">Resources</h4>
            <ul className="space-y-3">
              <li><a href="#" className="hover:text-blue-400 transition-colors">Help Center</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Documentation</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Community</a></li>
              <li><a href="#" className="hover:text-blue-400 transition-colors">Partners</a></li>
            </ul>
          </div>
        </div>
        <div className="text-center pt-12 border-t border-slate-800 text-slate-500">
          <p>© 2025 Advocate Box. All rights reserved. | <a href="#" className="hover:text-blue-400">Privacy Policy</a> | <a href="#" className="hover:text-blue-400">Terms of Service</a></p>
        </div>
      </footer>
    </div>
  );
}

