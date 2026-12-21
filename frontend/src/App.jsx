import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import AccountLayout from './layouts/AccountLayout';
import AdminLayout from './layouts/AdminLayout';
import MainLayout from './layouts/MainLayout';

import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import InfoPage from './pages/InfoPage';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ProductDetail from './pages/ProductDetail';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import Reviews from './pages/Reviews';
import Shop from './pages/Shop';

import AccountHome from './pages/account/AccountHome';
import Addresses from './pages/account/Addresses';
import OrderDetail from './pages/account/OrderDetail';
import Orders from './pages/account/Orders';

import AdminOrders from './pages/admin/AdminOrders';
import AdminLogin from './pages/admin/AdminLogin';
import Categories from './pages/admin/Categories';
import Customers from './pages/admin/Customers';
import Dashboard from './pages/admin/Dashboard';
import Products from './pages/admin/Products';
import Settings from './pages/admin/Settings';
import SizesColors from './pages/admin/SizesColors';
import Stock from './pages/admin/Stock';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="admin/login" element={<AdminLogin />} />
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="boutique" element={<Shop />} />
          <Route path="produit/:id" element={<ProductDetail />} />
          <Route path="panier" element={<Cart />} />
          <Route path="commande" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="connexion" element={<Login />} />
          <Route path="inscription" element={<Register />} />
          <Route path="mot-de-passe-oublie" element={<ForgotPassword />} />
          <Route path="reinitialiser-mot-de-passe" element={<ResetPassword />} />
          <Route path="avis" element={<Reviews />} />
          <Route path="contact" element={<Contact />} />
          {['a-propos', 'livraison', 'retours', 'cgv', 'confidentialite'].map((p) => (
            <Route key={p} path={p} element={<InfoPage />} />
          ))}

          <Route path="compte" element={<ProtectedRoute><AccountLayout /></ProtectedRoute>}>
            <Route index element={<AccountHome />} />
            <Route path="commandes" element={<Orders />} />
            <Route path="commandes/:id" element={<OrderDetail />} />
            <Route path="adresses" element={<Addresses />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="admin" element={<ProtectedRoute admin><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="produits" element={<Products />} />
          <Route path="commandes" element={<AdminOrders />} />
          <Route path="clients" element={<Customers />} />
          <Route path="categories" element={<Categories />} />
          <Route path="tailles-couleurs" element={<SizesColors />} />
          <Route path="stock" element={<Stock />} />
          <Route path="parametres" element={<Settings />} />
        </Route>
      </Routes>
    </>
  );
}
