import { Navigation } from "@/components/Navigation";
import { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        {children}
      </main>
      <footer className="bg-muted/30 border-t py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Company Info */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <img 
                  src="/lovable-uploads/522535fe-b8e2-4598-aaa4-fe680d012385.png" 
                  alt="Soundzy World Global Logo" 
                  className="h-8 w-auto"
                />
                <span className="font-bold">SWG</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Professional entertainment and creative services worldwide. 
                Redefining excellence since 2017.
              </p>
              <p className="text-xs text-muted-foreground">
                CAC RC 7304047
              </p>
            </div>
            
            {/* Services */}
            <div>
              <h3 className="font-semibold mb-4">Services</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>DJ & Entertainment</li>
                <li>Sound Engineering</li>
                <li>Event Production</li>
                <li>Music Production</li>
                <li>Web & Graphic Design</li>
                <li>Equipment Sales</li>
              </ul>
            </div>
            
            {/* Quick Links */}
            <div>
              <h3 className="font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/" className="hover:text-primary transition-colors">Home</a></li>
                <li><a href="/dj" className="hover:text-primary transition-colors">DJ Services</a></li>
                <li><a href="/creative" className="hover:text-primary transition-colors">Creative Services</a></li>
                <li><a href="/shop" className="hover:text-primary transition-colors">Shop</a></li>
              </ul>
            </div>
            
            {/* Contact */}
            <div>
              <h3 className="font-semibold mb-4">Contact</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Royal Paragon Street</p>
                <p>by Iwofe Road, PH</p>
                <div className="pt-2">
                  <p className="font-medium text-foreground">+234 816 668 7167</p>
                  <p>soundzybeatz@gmail.com</p>
                </div>
                <div className="pt-2">
                  <a 
                    href="https://wa.me/2348166687167" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-block bg-[#25D366] text-white px-3 py-1 rounded text-xs hover:bg-[#25D366]/90 transition-colors"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2024 Soundzy World Global. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};