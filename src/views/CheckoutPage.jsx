// CheckoutPage.js
import React, { useState } from 'react';
import './styles/CheckoutPage.css';
import { useNavigate, useParams } from 'react-router-dom';
import AuthPage from '../auth/AuthPages';
import { StoreController } from '../services/StoreController';
import OrderService from '../services/OrderService';

const CheckoutPage = ({ order, handleConfirmAndPay, user, setUser, calculateTotal, store }) => {
  const [paymentMethod, setPaymentMethod] = useState('instore');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  // One key per checkout visit: a retry after a failed or slow save reuses it,
  // so the same order is written again rather than duplicated.
  const [orderKey] = useState(() => OrderService.newOrderKey());
  const navigate = useNavigate();
  const { id } = useParams();

  const storex = StoreController.getStoreById(parseInt(id));

  const handleCheckout = async () => {
    if (!user?.uid) {
      setStatus('Please log in or register below before placing your order.');
      return;
    }
    setLoading(true);
    setStatus('Processing order...');

    try {
      const payload = {
        orderKey,
        paymentMethod,
        note,
        user: {uid: user.uid, name: user.name},
        storeId: store?.id || id,
      };

      const created = await handleConfirmAndPay(payload);
      if(created) {
        setStatus('✅ Order placed successfully!');
        setTimeout(() => navigate('/print'), 1500);
      }
      else {
        setStatus("❌ Oops... Something went wrong. Try again later.")
      }
    } catch (err) {
      console.error(err);
      setStatus('❌ Failed to place order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="checkout-wrapper">
      <h2 className="checkout-heading">Review & Place Your Order</h2>
      <div className="checkout-box">
        <div className="checkout-section">
          <p><strong>{user?.name}</strong></p>
          <p><strong>{user?.phone}</strong> </p>
          <p><strong>Items:</strong> {order?.length || 0}</p>
          <p><strong>Total:</strong> R{calculateTotal(order)}</p>
          
        </div>

        <div className="checkout-receipt">
          {order?.map((product, index) => (
            <div key={index} className="checkout-item">
              <span>{product.name}</span>
              <span>R{product.price}</span>
            </div>
          ))}
        </div>

        <label className="checkout-label">
          Payment Method:
          <select
            className="checkout-select"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
          >
            <option value="instore">In-store</option>
            <option value="cod">Cash on Delivery</option>
            <option value="online" disabled>Online Payment (Coming Soon)</option>
          </select>
        </label>
        
        <label>{storex?.paymentDetails?.description}</label>
          
        <textarea
          className="checkout-note"
          placeholder="Add a note (e.g., no onions, ring when outside)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        ></textarea>

        {!user && <AuthPage onUserLoggedIn={setUser} dontNavigate={true}/>}
        {status && <p className="checkout-status">{status}</p>}

        <div className="checkout-actions">
          <button
            className="checkout-btn secondary"
            onClick={() => navigate(-1)}
            disabled={loading}
          >
            Back
          </button>
          <button
            className="checkout-btn primary"
            onClick={handleCheckout}
            disabled={loading || !user}
          >
            {loading ? 'Placing Order...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
