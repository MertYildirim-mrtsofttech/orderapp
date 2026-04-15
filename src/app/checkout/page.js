// app/checkout/page.js
'use client';

import { useCart } from '@/components/CartContext';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CheckoutPage() {
  const { cart, getTotalAmount, clearCart } = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);
  
  const [customerInfo, setCustomerInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: ''
  });
  
  // Sepet boşsa ana sayfaya yönlendir
  if (cart.length === 0 && !success) {
    return (
      <div className="text-center py-10">
        <h1 className="text-2xl font-bold mb-4">Sipariş</h1>
        <p className="text-gray-500 mb-4">Sepetiniz boş.</p>
        <Link 
          href="/"
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
        >
          Alışverişe Devam Et
        </Link>
      </div>
    );
  }
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setCustomerInfo(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customerInfo,
          cartItems: cart,
          totalAmount: getTotalAmount()
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setSuccess(true);
        setOrderId(data.orderId);
        clearCart();
      } else {
        alert('Sipariş oluşturulurken bir hata oluştu: ' + data.error);
      }
    } catch (error) {
      console.error('Sipariş hatası:', error);
      alert('Bir hata oluştu, lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };
  
  if (success) {
    return (
      <div className="max-w-md mx-auto py-10 text-center">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-2xl font-bold mb-4 text-green-600">Sipariş Tamamlandı!</h1>
          <p className="mb-4">Sipariş numaranız: #{orderId}</p>
          <p className="mb-6 text-gray-600">Siparişiniz başarıyla alındı. Siparişinizle ilgili bilgiler e-posta adresinize gönderilmiştir.</p>
          <Link 
            href="/"
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Ana Sayfaya Dön
          </Link>
        </div>
      </div>
    );
  }
  
  return (
    <div className="py-6">
      <h1 className="text-2xl font-bold mb-6 text-center">Sipariş Bilgileri</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Müşteri Bilgi Formu */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Teslimat Bilgileri</h2>
          
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ad</label>
                <input
                  type="text"
                  name="firstName"
                  value={customerInfo.firstName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Soyad</label>
                <input
                  type="text"
                  name="lastName"
                  value={customerInfo.lastName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
              <input
                type="email"
                name="email"
                value={customerInfo.email}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
              <input
                type="tel"
                name="phone"
                value={customerInfo.phone}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Adres</label>
              <textarea
                name="address"
                value={customerInfo.address}
                onChange={handleChange}
                required
                rows="3"
                className="w-full px-3 py-2 border rounded-md"
              ></textarea>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-green-500 text-white py-2 rounded-md ${
                loading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-green-600'
              }`}
            >
              {loading ? 'İşleniyor...' : 'Siparişi Tamamla'}
            </button>
          </form>
        </div>
        
        {/* Sipariş Özeti */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Sipariş Özeti</h2>
          
          <div className="border-b pb-4 mb-4">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between mb-2">
                <div>
                  <span className="font-medium">{item.name}</span>
                  <span className="text-gray-500 ml-2">x {item.quantity}</span>
                </div>
                <span>{(item.price * item.quantity).toFixed(2)} TL</span>
              </div>
            ))}
          </div>
          
          <div className="flex justify-between text-xl font-semibold">
            <span>Toplam:</span>
            <span>{getTotalAmount().toFixed(2)} TL</span>
          </div>
        </div>
      </div>
    </div>
  );
}