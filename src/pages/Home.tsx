import { HeroSection } from "@/components/HeroSection";
import { ServiceGrid } from "@/components/ServiceGrid";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import heroHomeImg from "@/assets/hero-home.jpg";
import { Calendar, Award, Users, Phone } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <HeroSection
        backgroundImage={heroHomeImg}
        headline="Soundzy World Global"
        subheadline="Redefining entertainment and general services worldwide. Event production. Music production. Equipment deals. Media and branding solutions."
      />

      {/* About Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">About SWG</h2>
              <p className="text-lg text-muted-foreground mb-6 leading-relaxed">
                Founded in 2017, Soundzy World Global has been at the forefront of entertainment 
                and creative services. We specialize in delivering world-class experiences through 
                our comprehensive range of services including DJ entertainment, sound engineering, 
                event production, and creative media solutions.
              </p>
              <div className="flex items-center gap-4 mb-6">
                <Badge variant="outline" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Founded 2017
                </Badge>
                <Badge variant="outline" className="flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  CAC RC 7304047
                </Badge>
              </div>
              <Button variant="hero" size="lg">
                Learn More About Us
              </Button>
            </div>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Users className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">500+ Events</h3>
                      <p className="text-sm text-muted-foreground">Successfully managed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-lg bg-secondary/10 flex items-center justify-center">
                      <Award className="h-6 w-6 text-secondary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Certified Professionals</h3>
                      <p className="text-sm text-muted-foreground">Licensed and insured</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Services Preview */}
      <ServiceGrid />

      {/* Credentials Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Official Registration & Credentials</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Soundzy World Global is officially registered with CAC RC 7304047 and certified 
            by professional entertainment industry bodies.
          </p>
          
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="group hover:shadow-brand transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                  <Award className="h-5 w-5" />
                  CAC Registration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-[4/5] bg-muted rounded-lg mb-4 flex items-center justify-center">
                  <img 
                    src="/lovable-uploads/cb37f73a-1e79-4c0c-b276-d70cc334020e.png" 
                    alt="CAC Registration Certificate"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <p className="text-sm text-muted-foreground">RC 7304047</p>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-brand transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                  <Award className="h-5 w-5" />
                  Nollywood Work Permit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-[4/5] bg-muted rounded-lg mb-4 flex items-center justify-center">
                  <img 
                    src="/lovable-uploads/8145e5df-a0a6-4ad7-b79b-64dd23291a18.png" 
                    alt="Nollywood Work Permit"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <p className="text-sm text-muted-foreground">Licensed to work</p>
              </CardContent>
            </Card>

            <Card className="group hover:shadow-brand transition-all duration-300">
              <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2">
                  <Award className="h-5 w-5" />
                  AMPSOMI Membership
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-[4/5] bg-muted rounded-lg mb-4 flex items-center justify-center">
                  <img 
                    src="/lovable-uploads/a93d22b2-9d29-4935-8eb8-8b99f328cbd5.png" 
                    alt="AMPSOMI Certificate"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <p className="text-sm text-muted-foreground">Certified member</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Soundzy World TV Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Soundzy World TV</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Stay tuned for our upcoming digital channels featuring the latest in entertainment, 
            music, and behind-the-scenes content.
          </p>
          
          <div className="bg-gradient-primary rounded-lg p-8 text-primary-foreground">
            <h3 className="text-2xl font-bold mb-4">Coming Soon</h3>
            <p className="mb-6">
              YouTube, Facebook, and TikTok channels launching soon. 
              Follow us for exclusive content and updates.
            </p>
            <Button variant="outline" size="lg" className="bg-white/10 border-white/30 text-white hover:bg-white/20">
              Get Notified
            </Button>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Book a Service?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Get in touch with us today for professional entertainment and creative services 
            tailored to your needs.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="whatsapp" size="xl" asChild>
              <a 
                href="https://wa.me/2348166687167" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3"
              >
                <Phone className="h-5 w-5" />
                WhatsApp: +234 816 668 7167
              </a>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <a href="mailto:soundzybeatz@gmail.com">
                Email: soundzybeatz@gmail.com
              </a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}