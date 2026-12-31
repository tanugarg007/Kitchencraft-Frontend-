import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ListProvider } from "./context/ListContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import FloatingButtons from "./components/FloatingButtons.jsx";
import BottomBar from "./components/BottomBar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminLayout from "./admin/layout/AdminLayout.jsx";

import Home from "./pages/Home.jsx";
import MyList from "./pages/MyList.jsx";
import Catalog from "./pages/Catalog.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import BuyNow from "./pages/BuyNow.jsx";
import Checkout from "./pages/Checkout.jsx";
import Cart from "./pages/Cart.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import NotFound from "./pages/NotFound.jsx";
import Account from "./pages/Account.jsx";
import Orders from "./pages/Orders.jsx";
import OrderSuccess from "./pages/OrderSuccess.jsx";

import Login from "./admin/pages/Login.jsx";
import ForgotPassword from "./admin/pages/ForgotPassword.jsx";
import Dashboard from "./admin/pages/Dashboard.jsx";
import ProductsAdmin from "./admin/pages/Products.jsx";
import ProductForm from "./admin/pages/ProductForm.jsx";
import CategoriesAdmin from "./admin/pages/Categories.jsx";
import EnquiriesAdmin from "./admin/pages/Enquiries.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import SettingsAdmin from "./admin/pages/Settings.jsx";
import ChangePassword from "./admin/pages/ChangePassword.jsx";
import ReviewsAdmin from "./admin/pages/Reviews.jsx";
import OrdersAdmin from "./admin/pages/Orders.jsx";
import PaymentsAdmin from "./admin/pages/Payments.jsx";
import AdminsAdmin from "./admin/pages/Admins.jsx";

export default function App() {
  return (
    <AuthProvider>
      <ListProvider>
        <CartProvider>
        <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/admin/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<ProductsAdmin />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id/edit" element={<ProductForm />} />
          <Route path="categories" element={<CategoriesAdmin />} />
          <Route path="enquiries" element={<ErrorBoundary><EnquiriesAdmin /></ErrorBoundary>} />
          <Route path="settings" element={<SettingsAdmin />} />
          <Route path="reviews" element={<ReviewsAdmin />} />
          <Route path="orders" element={<ErrorBoundary><OrdersAdmin /></ErrorBoundary>} />
          <Route path="payments" element={<ErrorBoundary><PaymentsAdmin /></ErrorBoundary>} />
          <Route path="admins" element={<AdminsAdmin />} />
          <Route path="change-password" element={<ChangePassword />} />
        </Route>

        <Route path="/*" element={
          <>
            <Navbar />
            <main className="min-h-screen">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/buy-now/:slug" element={<ProtectedRoute><BuyNow /></ProtectedRoute>} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/my-list" element={<MyList />} />
                <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
                <Route path="/order-success" element={<ProtectedRoute><OrderSuccess /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <FloatingButtons />
            <BottomBar />
          </>
        } />
      </Routes>
        </CartProvider>
      </ListProvider>
    </AuthProvider>
  );
}