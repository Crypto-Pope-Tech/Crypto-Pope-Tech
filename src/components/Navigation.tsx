import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, Phone, MessageCircle } from "lucide-react";

export const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: "Soundzy World Global", href: "/" },
    { label: "Soundzy Entertainment Services", href: "/dj" },
    { label: "General Service", href: "/creative" },
    { label: "Marketplace Shopping 🛒🛍️", href: "/shop" },
    { label: "Register", href: "/auth" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const ContactButtons = () => (
    <div className="flex items-center gap-2">
      <Button 
        variant="whatsapp" 
        size="sm"
        asChild
      >
        <a 
          href="https://wa.me/2348166687167" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-2"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
      </Button>
      <Button 
        variant="outline" 
        size="sm"
        asChild
      >
        <a 
          href="mailto:soundzybeatz@gmail.com"
          className="flex items-center gap-2"
        >
          <Phone className="h-4 w-4" />
          Email
        </a>
      </Button>
    </div>
  );

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
      <div className="container flex h-20 md:h-24 items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-3">
          <img 
            src="/lovable-uploads/522535fe-b8e2-4598-aaa4-fe680d012385.png" 
            alt="Soundzy World Global Logo" 
            className="h-14 w-auto md:h-20 lg:h-24"
          />
          <div className="flex flex-col">
            <span className="font-bold text-xl md:text-2xl lg:text-3xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              SWG
            </span>
            <span className="text-xs md:text-sm text-muted-foreground hidden sm:block">
              Soundzy World Global
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center space-x-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                isActive(item.href) 
                  ? "text-primary font-semibold" 
                  : "text-muted-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Desktop Contact Buttons */}
        <div className="hidden md:flex">
          <ContactButtons />
        </div>

        {/* Mobile Menu */}
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm" className="md:hidden">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] sm:w-[400px]">
            <div className="flex flex-col space-y-4 mt-6">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`text-lg font-medium transition-colors hover:text-primary ${
                    isActive(item.href) 
                      ? "text-primary font-semibold" 
                      : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-4 border-t">
                <ContactButtons />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
};