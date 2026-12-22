import React from 'react';
import './styles/ReceiptView.css';
import { Link, useNavigate } from 'react-router-dom';
import { formatRand, receiptTotalCents } from '../domain/orders';

const ReceiptView = ({ orders, store, user, setSuccessOrder }) => {

  const orderId = orders?.[0]?.id;
  // The time the order was placed, so a reprint shows the same date.
  const placedAtMs = orders?.[0]?.createdAtMs || parseInt(String(orderId).split('-')[0], 10);
  const timestamp = Number.isFinite(placedAtMs) ? new Date(placedAtMs).toLocaleString() : '';
  const total = formatRand(receiptTotalCents(orders));

  const navigate = useNavigate();

  if (!orders || orders.length === 0) return <p>No order found.</p>;

  const print = () =>{
    if (window.location.href.includes("print")){
      window.print();
    }else{
      navigate('/print');
      setSuccessOrder(false);
    }
    
  }
  return (
    <div className="receipt-paper">
      <h2 className="receipt-title">{store?.name}</h2>
      <p>Contact: {store?.contacts}</p>
      <p>{store?.paymentDetails?.description}</p>
      <h2 className="receipt-subtext">Order <strong>#{orderId}</strong></h2>
      <p className="receipt-subtext">Date: {timestamp}</p>
      {user && <p><strong>{user.name}</strong> {user.phone}</p>}

      <hr />

      {orders.map((order, index) => (
        <div key={index} className="receipt-line">
          <span>{order?.product.name}</span>
          <span>R{order?.product.price}</span>
        </div>
      ))}

      <hr />

      <div className="receipt-total">
        <strong>Total</strong>
        <strong>{total}</strong>
      </div>

      <p className="receipt-footer">Thank you for your order{user?` ${user.name}`:''}!</p>
      <p className="receipt-footer">JENETE APPS ©</p>
      <Link to='/print' className='no-print receipt-actions' onClick={(e)=>{
        e.preventDefault();
        print();
      }}> Print</Link>    
      <Link to={`/orders/${store?.id}`} className='no-print'>Track</Link>
      <Link to={`/menu/${store?.id}`} className='go-back-button'>Go to menu</Link>
    </div>
  );
};

export default ReceiptView;
