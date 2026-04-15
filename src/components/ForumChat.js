'use client';

import { useEffect, useState, useRef } from 'react';
import ChatBox from './ChatBox';

export default function ForumChat({ currentUser }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const messagesRef = useRef([]); // Mesajları saklamak için ref
  const messageContainerRef = useRef(null); // Mesaj container için ref

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Yeni mesajı ekran güncellemesi olmadan ekleyen fonksiyon
  const addNewMessageToDOM = (msg) => {
    if (!messageContainerRef.current) return;
    
    const isCurrentUser = currentUser.email === msg.email;
    const userName = `${msg.first_name} ${msg.last_name}`;
    
    // Yeni mesaj için div oluştur
    const messageDiv = document.createElement('div');
    messageDiv.className = `flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} mt-4`;
    
    // Mesaj içeriği HTML
    let messageHTML = `
      <div id="${isCurrentUser ? 'msg' : 'msg-other'}" 
           class="max-w-[80%] p-3 rounded-lg ${isCurrentUser ? 'bg-orange-100' : 'bg-gray-200'} text-gray-800">
        <div class="font-medium text-sm mb-1">${userName}</div>
    `;
    
    // Eğer mesaj varsa, mesajı ekle
    if (msg.message) {
      messageHTML += `<p>${msg.message}</p>`;
    }
    
    // Eğer resim varsa, resmi ekle
    if (msg.image_path) {
      messageHTML += `<div class="mt-2">
        <img src="${msg.image_path}" alt="Mesaj resmi" class="max-w-full rounded-md" />
      </div>`;
    }
    
    // Mesaj tarihini ekle
    messageHTML += `
        <div class="text-xs text-gray-500 mt-1 text-right">
          ${formatDate(msg.created_at)}
        </div>
      </div>
    `;
    
    messageDiv.innerHTML = messageHTML;
    
    // Mesaj container'a ekle
    messageContainerRef.current.appendChild(messageDiv);
    scrollToBottom();
  };

  // Forum mesajlarını getir - DOM manipülasyonu ile güncelleme
  const fetchMessages = async () => {
    if (messagesRef.current.length === 0) {
      setLoading(true);
    }
    
    try {
      const response = await fetch('/api/messages/forum');
      if (response.ok) {
        const data = await response.json();
        const newMessages = data.messages.reverse(); // En yeni mesajlar altta gösterilecek şekilde sırala
        
        // İlk yükleme ise normal state güncelleme
        if (messagesRef.current.length === 0) {
          messagesRef.current = newMessages;
          setMessages(newMessages);
          return;
        }
        
        // Yeni mesajları bul
        const existingIds = new Set(messagesRef.current.map(m => m.id));
        const actualNewMessages = newMessages.filter(msg => !existingIds.has(msg.id));
        
        // Yeni mesaj varsa DOM'a ekle
        if (actualNewMessages.length > 0) {
          actualNewMessages.forEach(msg => {
            addNewMessageToDOM(msg);
          });
          
          // Ref'i güncelle ama state'i güncelleme (UI refresh olmasın)
          messagesRef.current = newMessages;
        }
      }
    } catch (error) {
      console.error('Forum mesajları alınamadı:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mesaj gönderme işlemi
  const handleSendMessage = async (message, imagePath) => {
    try {
      const response = await fetch('/api/messages/forum', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message,
          imagePath 
        }),
      });

      if (response.ok) {
        // Mesaj gönderildikten sonra mesajları yenile
        fetchMessages();
      }
    } catch (error) {
      console.error('Mesaj gönderilemedi:', error);
    }
  };

  // İlk yükleme ve periyodik güncelleme
  useEffect(() => {
    fetchMessages();
    
    // 5 saniyede bir mesajları yenile
    const intervalId = setInterval(fetchMessages, 5000);
    
    return () => clearInterval(intervalId);
  }, []);

  // Tarih formatını düzenleyen yardımcı fonksiyon
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="bg-white shadow-lg rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-4">Genel Sohbet</h2>
      
      <div className="border rounded-lg h-96 overflow-y-auto mb-4 p-4 bg-gray-50">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orange-500"></div>
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-gray-500 my-8">Henüz mesaj bulunmuyor.</p>
        ) : (
          <div className="space-y-4" ref={messageContainerRef}>
            {messages.map((msg) => {
              const isCurrentUser = currentUser.email === msg.email;
              const userName = `${msg.first_name} ${msg.last_name}`;
              
              return (
                <div
                  key={msg.id} 
                  className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}
                >
                  <div id={isCurrentUser ? "msg" : "msg-other"}
                    className={`max-w-[80%] p-3 rounded-lg ${
                      isCurrentUser 
                        ? 'bg-orange-100 text-gray-800' 
                        : 'bg-gray-200 text-gray-800'
                    }`}
                  >
                    <div className="font-medium text-sm mb-1">{userName}</div>
                    {msg.message && <p>{msg.message}</p>}
                    {msg.image_path && (
                      <div className="mt-2">
                        <img id="imgsize" 
                          src={msg.image_path} 
                          alt="Mesaj resmi"
                          className="max-w-full rounded-md"
                        />
                      </div>
                    )}
                    <div className="text-xs text-gray-500 mt-1 text-right">
                      {formatDate(msg.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
      
      <ChatBox onSendMessage={handleSendMessage} placeholder="Genel sohbete mesaj yazın..." />
    </div>
  );
}