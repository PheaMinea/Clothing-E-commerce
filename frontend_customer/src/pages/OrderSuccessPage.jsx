import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const OrderSuccessPage = () => {
  const { transactionId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { clearCart } = useCart();
  const cartCleared = useRef(false);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [verificationStatus, setVerificationStatus] = useState('verifying');

  useEffect(() => {
    const verifyAndGetOrder = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log('Verifying payment for transaction:', transactionId);
        
        let verification = null;
        try {
          verification = await orderService.verifyPayment(transactionId);
        } catch (verifyErr) {
          console.error('Payment verification request failed:', verifyErr);
        }
        const orderData = await orderService.getOrderByTransaction(transactionId);
        setOrder(orderData);
        const paid = verification?.verified || ['paid', 'success', 'succeeded'].includes(String(orderData.payment_status).toLowerCase());
        setVerificationStatus(paid ? 'success' : 'pending');
        if (paid && !cartCleared.current) {
          cartCleared.current = true;
          clearCart();
        }
      } catch (err) {
        console.error('Could not load order status:', err);
        setError('We could not load this order status. Please retry or check your order history.');
      } finally {
        setLoading(false);
      }
    };

    if (transactionId) {
      verifyAndGetOrder();
    }
  }, [transactionId, retryCount, clearCart]);

  // Handle loading states
  if (loading || authLoading) {
    return (
      <div className="container-custom py-16">
        <LoadingSpinner />
      </div>
    );
  }

  // Handle error state
  if (error) {
    return (
      <div className="container-custom py-16">
        <div className="max-w-2xl mx-auto text-center">
          <ExclamationTriangleIcon className="h-24 w-24 text-yellow-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold mb-4">Payment Verification</h1>
          <p className="text-gray-600 mb-8">{error}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => setRetryCount((count) => count + 1)} className="btn-secondary px-6 py-3">Retry</button>
            <Link to="/products" className="btn-primary px-6 py-3">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Handle no order found
  if (!order) {
    return (
      <div className="container-custom py-16">
        <div className="max-w-2xl mx-auto text-center">
          <ExclamationTriangleIcon className="h-24 w-24 text-yellow-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold mb-4">Order Not Found</h1>
          <p className="text-gray-600 mb-8">
            We couldn't find an order with this transaction ID.
          </p>
          <Link to="/products" className="btn-primary px-6 py-3">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-custom py-16">
      <div className="max-w-2xl mx-auto">
        {verificationStatus === 'pending' && (
          <div className="mb-6 bg-blue-50 border-l-4 border-blue-400 p-4 rounded-md">
            <p className="text-sm text-blue-700">
              <strong className="font-medium">Note:</strong> Your order has been received but payment 
              verification is pending. We'll notify you once confirmed.
            </p>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <CheckCircleIcon className="h-24 w-24 text-green-500 mx-auto mb-6" />
          
          <h1 className="text-3xl font-bold mb-4">
            {verificationStatus === 'success' ? 'Thank You for Your Order!' : 'Order received'}
          </h1>
          
          <p className="text-gray-600 mb-8">
            {verificationStatus === 'success' ? 'Payment has been confirmed.' : 'Your payment remains unconfirmed.'}
          </p>

          <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
            <h2 className="text-xl font-semibold mb-4">Order Details</h2>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Order Number:</span>
                <span className="font-medium">{order.transaction_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Amount:</span>
                <span className="font-medium text-primary-600">
                  ${order.total_amount?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Payment Status:</span>
                <span className={`font-medium ${
                  verificationStatus === 'success'
                    ? 'text-green-600' 
                    : 'text-yellow-600'
                }`}>
                  {verificationStatus === 'success' ? 'Paid' : order.payment_status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Order Status:</span>
                <span className="capitalize">{order.status}</span>
              </div>
            </div>

            <div className="border-t mt-4 pt-4">
              <h3 className="font-semibold mb-2">Items Ordered:</h3>
              <div className="space-y-2">
                {order.items?.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>
                      {item.product_name} x {item.quantity}
                      <span className="text-gray-500 ml-1">
                        ({item.color}, {item.size})
                      </span>
                    </span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/products"
              className="bg-primary-600 text-white px-6 py-3 rounded-md hover:bg-primary-700 transition-colors"
            >
              Continue Shopping
            </Link>
            {user ? (
              <Link
                to="/profile"
                className="bg-gray-200 text-gray-800 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
              >
                View My Orders
              </Link>
            ) : (
              <Link
                to="/"
                className="bg-gray-200 text-gray-800 px-6 py-3 rounded-md hover:bg-gray-300 transition-colors"
              >
                Return to Home
              </Link>
            )}
          </div>

          {!user && (
            <p className="text-sm text-gray-500 mt-4">
              <Link to="/register" className="text-primary-600 hover:underline">
                Create an account
              </Link>{' '}
              to track your order and save your details for next time.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessPage;
