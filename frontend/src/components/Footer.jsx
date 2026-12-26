import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-mark" style={{ color: "#fff", marginBottom: 14 }}>
              <span className="brand-dot">V</span>
              Velora
            </Link>
            <p style={{ fontSize: 14, color: "#a6aeb7", maxWidth: 320, lineHeight: 1.65 }}>
              A unified marketplace bringing thoughtfully curated everyday products and beloved
              neighborhood restaurants right to your doorstep — with simple Cash on Delivery.
            </p>
          </div>

          <div>
            <h4>Explore</h4>
            <Link to="/products">All Products</Link>
            <Link to="/products?on_sale=true">Special Offers</Link>
            <Link to="/restaurants">Restaurants</Link>
            <Link to="/cart">Shopping Cart</Link>
          </div>

          <div>
            <h4>Account</h4>
            <Link to="/dashboard">My Profile</Link>
            <Link to="/dashboard?tab=orders">Order History</Link>
            <Link to="/login">Customer Sign In</Link>
            <Link to="/register">Create Account</Link>
            <Link to="/admin/login">Admin Portal</Link>
          </div>

          <div>
            <h4>Contact &amp; Support</h4>
            <div className="stack" style={{ gap: 10, fontSize: 14, color: "#b5bcc3" }}>
              <span className="row" style={{ gap: 8 }}>
                <MapPin size={15} /> velora, Boyampalayam, Tirupur, Tamil Nadu, India
              </span>
              <span className="row" style={{ gap: 8 }}>
                <Phone size={15} /> +91 8072313720
              </span>
              <span className="row" style={{ gap: 8 }}>
                <Mail size={15} /> a.ramya6482@gmail.com
              </span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Velora Marketplace. All rights reserved.</span>
          <span>Cash on Delivery · Powered by React, Express.js &amp; JSON File Database</span>
        </div>
      </div>
    </footer>
  );
}
