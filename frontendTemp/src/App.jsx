import { Routes, Route } from "react-router-dom";
import { InvoiceProvider } from "./context/InvoiceContext";
import Login from "./pages/Login";
import UserType from "./pages/UserType";
import Home from "./pages/Home";
import MarketPlace from "./pages/MarketPlace";
import TokenizeInvoice from "./pages/TokenizeInvoice";
import BuyInvoice from "./pages/BuyInvoice";
import InvoiceDetails from "./pages/InvoiceDetails";
import Profile from "./pages/Profile";

function App() {
  return (
    <InvoiceProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/type" element={<UserType />} />
        <Route path="/home" element={<Home />} />
        <Route path="/marketplace" element={<MarketPlace />} />
        <Route path="/tokenize" element={<TokenizeInvoice />} />
        <Route path="/invoice/:invoicePda/buy" element={<BuyInvoice />} />
        <Route path="/invoice/:id/buy" element={<BuyInvoice />} />
        <Route path="/invoice/:id" element={<InvoiceDetails />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
    </InvoiceProvider>
  );
}

export default App;