import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from '../cart/CartDrawer';

const Layout = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex-grow pt-[106px]">{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
};

export default Layout;
