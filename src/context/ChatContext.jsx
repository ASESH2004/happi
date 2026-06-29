import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  getDocs,
  limit,
  startAfter,
  serverTimestamp,
  increment,
  writeBatch
} from 'firebase/firestore';
import { db, isDemoMode } from '../services/firebase';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

const MOCK_REPLIES = {
  alex_mercer: [
    "Hey! Just looking at your code. This layout looks absolutely stunning! 🚀",
    "I really love the glassmorphism headers. Makes the UI look very premium.",
    "Did you use Framer Motion for the message bubbles? The spring effect feels so smooth.",
    "I'm working on a React optimization project. Chat with you in a bit!",
    "Amazing work! Keep it up."
  ],
  sarah_connor: [
    "The future is what we make it. Ready to code? 🛡️",
    "I've checked the servers, looks like everything is running smoothly.",
    "No fate but what we make. Talk to you soon, need to run diagnostics.",
    "Double check the database rules. Security is always priority #1."
  ],
  david_attenborough: [
    "Fascinating. The messaging UI flows naturally, similar to a stream of water in the rainforest. 🌿",
    "Observing the user interactions in their natural habitat. Truly remarkable.",
    "Ah, a new message. How delightful.",
    "I am currently recording the migratory patterns of birds. Will write back later!"
  ],
  maya_lin: [
    "The typography spacing here is impeccable. Inter fits perfectly. 📐",
    "Minimalism is not about lack of something. It's about the perfect amount of something.",
    "I like the rounded corners of these message bubbles. Very modern.",
    "Working on a sculpture design. Let's touch base tomorrow."
  ]
};

const showNotification = (title, body, icon) => {
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification(title, { body, icon });
    } catch (e) {
      console.error('Error triggering notification:', e);
    }
  }
};

export function ChatProvider({ children }) {
  const { currentUser } = useAuth();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [typingUsers, setTypingUsers] = useState({}); // { chatId: { uid: boolean } }

  const lastVisibleMessage = useRef(null);
  const messagesLimit = 25;
  const replyTimeoutRef = useRef({});

  // 0. Notification Permission Request
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // 1. CHATS LIST LISTENER
  useEffect(() => {
    if (!currentUser) {
      setChats([]);
      setActiveChat(null);
      setLoadingChats(false);
      return;
    }

    setLoadingChats(true);

    if (!isDemoMode) {
      // Live Firebase Chats
      const q = query(
        collection(db, 'chats'),
        where('participants', 'array-contains', currentUser.uid),
        orderBy('lastMessage.timestamp', 'desc')
      );

      const unsubscribe = onSnapshot(q, async (snapshot) => {
        const chatsData = [];
        for (const changeDoc of snapshot.docs) {
          const chat = changeDoc.data();
          chat.id = changeDoc.id;

          // Fetch recipient profile info
          const otherUserId = chat.participants.find((id) => id !== currentUser.uid);
          if (otherUserId) {
            try {
              // Get other user's data (listen dynamically to support online state)
              // Store placeholder details first
              chat.recipient = {
                uid: otherUserId,
                displayName: 'Loading...',
                photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
                online: false,
                status: ''
              };
              
              // We'll update the recipient data in the state asynchronously
              chatsData.push(chat);
            } catch (err) {
              console.error('Failed to get recipient info:', err);
            }
          }
        }
        setChats(chatsData);
        setLoadingChats(false);

        // Fetch dynamic profiles for each chat
        snapshot.docs.forEach((changeDoc) => {
          const chat = changeDoc.data();
          const chatId = changeDoc.id;
          const otherUserId = chat.participants.find((id) => id !== currentUser.uid);
          if (otherUserId) {
            onSnapshot(doc(db, 'users', otherUserId), (userSnap) => {
              if (userSnap.exists()) {
                setChats((prevChats) =>
                  prevChats.map((c) =>
                    c.id === chatId ? { ...c, recipient: userSnap.data() } : c
                  )
                );
              }
            });
          }
        });
      }, (err) => {
        console.error('Error fetching chats:', err);
        setLoadingChats(false);
      });

      return unsubscribe;
    } else {
      // Demo Mode Chats (LocalStorage)
      const loadDemoChats = () => {
        const localChats = JSON.parse(localStorage.getItem(`happichat_demo_chats_${currentUser.uid}`) || '[]');
        const demoContacts = JSON.parse(localStorage.getItem('happichat_demo_contacts') || '[]');

        if (localChats.length === 0 && currentUser.uid.startsWith('demo_')) {
          // Initialize first default chats for fresh users
          const initialChats = [
            {
              id: `chat_sarah_${currentUser.uid}`,
              participants: [currentUser.uid, 'sarah_connor'],
              unreadCount: { [currentUser.uid]: 0, sarah_connor: 0 },
              typing: { [currentUser.uid]: false, sarah_connor: false },
              lastMessage: {
                text: "The future is what we make it. Ready to code? 🛡️",
                senderId: 'sarah_connor',
                timestamp: new Date().toISOString(),
                status: 'read'
              }
            },
            {
              id: `chat_alex_${currentUser.uid}`,
              participants: [currentUser.uid, 'alex_mercer'],
              unreadCount: { [currentUser.uid]: 0, alex_mercer: 0 },
              typing: { [currentUser.uid]: false, alex_mercer: false },
              lastMessage: {
                text: "Hey! Just looking at your code. This layout looks absolutely stunning! 🚀",
                senderId: 'alex_mercer',
                timestamp: new Date(Date.now() - 600000).toISOString(), // 10m ago
                status: 'read'
              }
            }
          ];

          // Initialize messages for these default chats
          initialChats.forEach(c => {
            const recipientId = c.participants.find(p => p !== currentUser.uid);
            const initMsgs = [
              {
                id: `msg_1_${c.id}`,
                senderId: currentUser.uid,
                text: "Hey there! Testing out this new chat application.",
                timestamp: new Date(Date.now() - 1200000).toISOString(),
                status: 'read'
              },
              {
                id: `msg_2_${c.id}`,
                senderId: recipientId,
                text: c.lastMessage.text,
                timestamp: c.lastMessage.timestamp,
                status: 'read'
              }
            ];
            localStorage.setItem(`happichat_demo_messages_${c.id}`, JSON.stringify(initMsgs));
          });

          localStorage.setItem(`happichat_demo_chats_${currentUser.uid}`, JSON.stringify(initialChats));
          
          // Map profiles
          const finalChats = initialChats.map(c => {
            const recId = c.participants.find(p => p !== currentUser.uid);
            return {
              ...c,
              recipient: demoContacts.find(cont => cont.uid === recId)
            };
          });
          setChats(finalChats);
        } else {
          // Normal load
          const finalChats = localChats.map(c => {
            const recId = c.participants.find(p => p !== currentUser.uid);
            const userProfile = demoContacts.find(cont => cont.uid === recId) || {
              uid: recId,
              displayName: 'Unknown User',
              photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
              online: false,
              status: ''
            };
            return {
              ...c,
              recipient: userProfile
            };
          });
          
          // Sort by last message timestamp desc
          finalChats.sort((a, b) => {
            const timeA = a.lastMessage ? new Date(a.lastMessage.timestamp) : 0;
            const timeB = b.lastMessage ? new Date(b.lastMessage.timestamp) : 0;
            return timeB - timeA;
          });

          setChats(finalChats);
        }
        setLoadingChats(false);
      };

      loadDemoChats();

      // Listen for local changes (simulates presence/typing events)
      const handleStorageChange = (e) => {
        if (e.key === `happichat_demo_chats_${currentUser.uid}` || e.key === 'happichat_demo_contacts') {
          loadDemoChats();
        }
      };

      window.addEventListener('storage', handleStorageChange);
      const interval = setInterval(loadDemoChats, 4000); // Heartbeat update for mock lists

      return () => {
        window.removeEventListener('storage', handleStorageChange);
        clearInterval(interval);
      };
    }
  }, [currentUser]);

  // 2. MESSAGES LISTENER (Dynamic subscription)
  useEffect(() => {
    if (!currentUser || !activeChat) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    setHasMoreMessages(true);
    lastVisibleMessage.current = null;

    if (!isDemoMode) {
      // Live Firebase Messages
      const q = query(
        collection(db, 'chats', activeChat.id, 'messages'),
        orderBy('timestamp', 'desc'),
        limit(messagesLimit)
      );

      let isFirstQuery = true;
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const msgs = [];
        snapshot.forEach((doc) => {
          msgs.push({ id: doc.id, ...doc.data() });
        });

        // Trigger notification for new messages
        if (!isFirstQuery) {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const msg = change.doc.data();
              if (msg.senderId !== currentUser.uid) {
                showNotification(activeChat.recipient.displayName, msg.text, activeChat.recipient.photoURL);
              }
            }
          });
        }
        isFirstQuery = false;
        
        // Firestore queries are sorted desc for pagination, reverse for UI
        setMessages(msgs.reverse());
        
        if (snapshot.docs.length > 0) {
          lastVisibleMessage.current = snapshot.docs[snapshot.docs.length - 1];
        }
        
        setHasMoreMessages(snapshot.docs.length === messagesLimit);
        setLoadingMessages(false);

        // Update read receipts for incoming messages
        markMessagesAsRead(activeChat.id);
      });

      // Listen to active chat typing status
      const unsubscribeChat = onSnapshot(doc(db, 'chats', activeChat.id), (docSnap) => {
        if (docSnap.exists()) {
          const chatData = docSnap.data();
          setTypingUsers((prev) => ({
            ...prev,
            [activeChat.id]: chatData.typing || {}
          }));
        }
      });

      return () => {
        unsubscribe();
        unsubscribeChat();
      };
    } else {
      // Demo Mode Messages
      const loadDemoMessages = () => {
        const key = `happichat_demo_messages_${activeChat.id}`;
        const allMsgs = JSON.parse(localStorage.getItem(key) || '[]');
        
        // Reverse for pagination logic representation
        const sorted = [...allMsgs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        setMessages(sorted);
        setLoadingMessages(false);
        setHasMoreMessages(false); // Demo mode loads all

        // Simulate read receipts marking
        let updated = false;
        const recipientId = activeChat.recipient.uid;
        const updatedMsgs = sorted.map(m => {
          if (m.senderId === recipientId && m.status !== 'read') {
            m.status = 'read';
            updated = true;
          }
          return m;
        });

        if (updated) {
          localStorage.setItem(key, JSON.stringify(updatedMsgs));
          // Reset unread count for current user in chat
          const userChats = JSON.parse(localStorage.getItem(`happichat_demo_chats_${currentUser.uid}`) || '[]');
          const idx = userChats.findIndex(c => c.id === activeChat.id);
          if (idx !== -1) {
            userChats[idx].unreadCount[currentUser.uid] = 0;
            localStorage.setItem(`happichat_demo_chats_${currentUser.uid}`, JSON.stringify(userChats));
          }
        }
      };

      loadDemoMessages();

      // Listen to local typing updates (simulated event)
      const checkTypingAndMessages = () => {
        loadDemoMessages();
        const activeLocalChat = JSON.parse(localStorage.getItem(`happichat_demo_chats_${currentUser.uid}`) || '[]')
          .find(c => c.id === activeChat.id);
        if (activeLocalChat) {
          setTypingUsers((prev) => ({
            ...prev,
            [activeChat.id]: activeLocalChat.typing || {}
          }));
        }
      };

      const interval = setInterval(checkTypingAndMessages, 1000);
      return () => clearInterval(interval);
    }
  }, [currentUser, activeChat]);

  // MARK MESSAGES AS READ (Firebase)
  const markMessagesAsRead = async (chatId) => {
    if (isDemoMode || !currentUser) return;
    try {
      const q = query(
        collection(db, 'chats', chatId, 'messages'),
        where('senderId', '!=', currentUser.uid),
        where('status', '!=', 'read')
      );
      
      const snapshot = await getDocs(q);
      if (snapshot.empty) return;

      const batch = writeBatch(db);
      snapshot.docs.forEach((docSnap) => {
        batch.update(docSnap.ref, { status: 'read' });
      });

      // Update local unread counter in the chat document
      const chatRef = doc(db, 'chats', chatId);
      batch.update(chatRef, {
        [`unreadCount.${currentUser.uid}`]: 0,
        [`lastMessage.status`]: 'read'
      });

      await batch.commit();
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  };

  // LOAD MORE MESSAGES (Infinite Scroll)
  const loadMoreMessages = async () => {
    if (isDemoMode || !activeChat || !hasMoreMessages || !lastVisibleMessage.current) return;

    setLoadingMessages(true);
    try {
      const q = query(
        collection(db, 'chats', activeChat.id, 'messages'),
        orderBy('timestamp', 'desc'),
        startAfter(lastVisibleMessage.current),
        limit(messagesLimit)
      );

      const snapshot = await getDocs(q);
      const newMsgs = [];
      snapshot.forEach((doc) => {
        newMsgs.push({ id: doc.id, ...doc.data() });
      });

      if (snapshot.docs.length > 0) {
        lastVisibleMessage.current = snapshot.docs[snapshot.docs.length - 1];
      }
      
      setHasMoreMessages(snapshot.docs.length === messagesLimit);
      setMessages((prev) => [...newMsgs.reverse(), ...prev]);
    } catch (err) {
      console.error('Error loading more messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  // SEND MESSAGE
  const sendMessage = async (text, attachment = null) => {
    if (!currentUser || !activeChat) return;

    const messageData = {
      senderId: currentUser.uid,
      text,
      timestamp: isDemoMode ? new Date().toISOString() : serverTimestamp(),
      status: 'sent'
    };

    if (attachment) {
      messageData.attachment = attachment; // { url, type, name }
    }

    if (!isDemoMode) {
      // Firebase Live Message
      try {
        const msgRef = await addDoc(collection(db, 'chats', activeChat.id, 'messages'), messageData);
        
        // Update last message in the chat document
        const chatRef = doc(db, 'chats', activeChat.id);
        const otherUserId = activeChat.participants.find(id => id !== currentUser.uid);
        
        await updateDoc(chatRef, {
          lastMessage: {
            text: attachment ? `📎 ${attachment.name}` : text,
            senderId: currentUser.uid,
            timestamp: serverTimestamp(),
            status: 'sent'
          },
          [`unreadCount.${otherUserId}`]: increment(1)
        });

        // Trigger background delivery check for recipients
        // In a complete app, cloud messaging/functions handle this.
        // We will simulate delivery by updating sent to delivered if recipient is online.
        setTimeout(async () => {
          try {
            const userSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', otherUserId)));
            if (!userSnap.empty) {
              const recipientData = userSnap.docs[0].data();
              if (recipientData.online) {
                await updateDoc(doc(db, 'chats', activeChat.id, 'messages', msgRef.id), {
                  status: 'delivered'
                });
                await updateDoc(chatRef, {
                  'lastMessage.status': 'delivered'
                });
              }
            }
          } catch (e) {
            console.error('Error simulating delivery status in firebase:', e);
          }
        }, 1500);

      } catch (err) {
        console.error('Error sending message to Firebase:', err);
      }
    } else {
      // Demo Mode Offline Simulation
      const key = `happichat_demo_messages_${activeChat.id}`;
      const localMsgs = JSON.parse(localStorage.getItem(key) || '[]');
      const msgId = `msg_demo_${Date.now()}`;
      
      const newMsg = { id: msgId, ...messageData };
      localMsgs.push(newMsg);
      localStorage.setItem(key, JSON.stringify(localMsgs));

      // Update chat last message
      const userChatsKey = `happichat_demo_chats_${currentUser.uid}`;
      const userChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
      const chatIndex = userChats.findIndex(c => c.id === activeChat.id);
      
      if (chatIndex !== -1) {
        userChats[chatIndex].lastMessage = {
          text: attachment ? `📎 ${attachment.name}` : text,
          senderId: currentUser.uid,
          timestamp: messageData.timestamp,
          status: 'sent'
        };
        // Increment other user's unread count
        const otherUserId = activeChat.recipient.uid;
        userChats[chatIndex].unreadCount[otherUserId] = (userChats[chatIndex].unreadCount[otherUserId] || 0) + 1;
        localStorage.setItem(userChatsKey, JSON.stringify(userChats));
      }

      // Simulate Tick Progressions: sent -> delivered (500ms) -> read (1200ms)
      setTimeout(() => {
        const msgs = JSON.parse(localStorage.getItem(key) || '[]');
        const idx = msgs.findIndex(m => m.id === msgId);
        if (idx !== -1 && msgs[idx].status === 'sent') {
          msgs[idx].status = 'delivered';
          localStorage.setItem(key, JSON.stringify(msgs));
          
          const chatsArr = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
          const cIdx = chatsArr.findIndex(c => c.id === activeChat.id);
          if (cIdx !== -1 && chatsArr[cIdx].lastMessage.status === 'sent') {
            chatsArr[cIdx].lastMessage.status = 'delivered';
            localStorage.setItem(userChatsKey, JSON.stringify(chatsArr));
          }
        }
      }, 700);

      // Read tick (only if recipient is simulated as online)
      if (activeChat.recipient.online) {
        setTimeout(() => {
          const msgs = JSON.parse(localStorage.getItem(key) || '[]');
          const idx = msgs.findIndex(m => m.id === msgId);
          if (idx !== -1 && msgs[idx].status === 'delivered') {
            msgs[idx].status = 'read';
            localStorage.setItem(key, JSON.stringify(msgs));
            
            const chatsArr = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
            const cIdx = chatsArr.findIndex(c => c.id === activeChat.id);
            if (cIdx !== -1 && chatsArr[cIdx].lastMessage.status === 'delivered') {
              chatsArr[cIdx].lastMessage.status = 'read';
              localStorage.setItem(userChatsKey, JSON.stringify(chatsArr));
            }
          }
        }, 1800);
      }

      // Clear any pending automatic replies for this chat
      if (replyTimeoutRef.current[activeChat.id]) {
        clearTimeout(replyTimeoutRef.current[activeChat.id]);
      }

      // Trigger Simulated AI Auto-Response in Demo Mode
      const recId = activeChat.recipient.uid;
      const replies = MOCK_REPLIES[recId] || [
        "That's interesting! Tell me more.",
        "Got it! Let me think about that.",
        "Awesome, let's connect later.",
        "Perfect. I am checking it out now."
      ];

      // Schedule typing start
      replyTimeoutRef.current[activeChat.id] = setTimeout(() => {
        // Set typing to true for recipient
        const chatsArr = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
        const cIdx = chatsArr.findIndex(c => c.id === activeChat.id);
        if (cIdx !== -1) {
          chatsArr[cIdx].typing = { ...chatsArr[cIdx].typing, [recId]: true };
          localStorage.setItem(userChatsKey, JSON.stringify(chatsArr));
        }

        // Schedule typing stop & response delivery
        replyTimeoutRef.current[activeChat.id] = setTimeout(() => {
          // Stop typing, append message
          const updatedChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
          const cIdx2 = updatedChats.findIndex(c => c.id === activeChat.id);
          const replyText = replies[Math.floor(Math.random() * replies.length)];
          const replyMsgId = `msg_reply_${Date.now()}`;
          const replyTime = new Date().toISOString();

          if (cIdx2 !== -1) {
            updatedChats[cIdx2].typing = { ...updatedChats[cIdx2].typing, [recId]: false };
            updatedChats[cIdx2].lastMessage = {
              text: replyText,
              senderId: recId,
              timestamp: replyTime,
              status: activeChat.id === activeChat.id ? 'read' : 'sent' // read if current chat is open
            };
            
            // Increment unread count for current user if chat is not open
            // Since it is the activeChat in our context, we'll mark as 0 unread
            updatedChats[cIdx2].unreadCount[currentUser.uid] = 0;
            localStorage.setItem(userChatsKey, JSON.stringify(updatedChats));
          }

          // Add reply to message database
          const msgsList = JSON.parse(localStorage.getItem(key) || '[]');
          msgsList.push({
            id: replyMsgId,
            senderId: recId,
            text: replyText,
            timestamp: replyTime,
            status: 'read'
          });
          localStorage.setItem(key, JSON.stringify(msgsList));

          // Trigger local storage listener manually for state updates
          window.dispatchEvent(new Event('storage'));

          // Trigger push notification if tab is hidden
          showNotification(activeChat.recipient.displayName, replyText, activeChat.recipient.photoURL);
        }, 2000); // 2s typing animation
      }, 2500); // Starts typing 2.5s after user sends
    }
  };

  // TYPING INDICATOR TRIGGER
  const setTypingState = async (isTyping) => {
    if (!currentUser || !activeChat) return;

    if (!isDemoMode) {
      // Firebase Typing State
      try {
        const chatRef = doc(db, 'chats', activeChat.id);
        await updateDoc(chatRef, {
          [`typing.${currentUser.uid}`]: isTyping
        });
      } catch (err) {
        console.error('Error setting typing state in Firestore:', err);
      }
    } else {
      // Demo Mode Typing State
      const userChatsKey = `happichat_demo_chats_${currentUser.uid}`;
      const userChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
      const cIdx = userChats.findIndex(c => c.id === activeChat.id);
      if (cIdx !== -1) {
        userChats[cIdx].typing = {
          ...userChats[cIdx].typing,
          [currentUser.uid]: isTyping
        };
        localStorage.setItem(userChatsKey, JSON.stringify(userChats));
      }
    }
  };

  // SEARCH USERS FOR STARTING NEW CHATS
  const searchUsers = async (searchTerm) => {
    const term = (searchTerm || '').toLowerCase().trim();

    if (!isDemoMode) {
      // Firebase Search - Fetch all and filter locally for demo purposes (so we can search both name and email)
      try {
        const q = query(collection(db, 'users'));
        const snapshot = await getDocs(q);
        const usersFound = [];
        snapshot.forEach((docSnap) => {
          const user = docSnap.data();
          if (user.uid !== currentUser.uid) {
            // Apply filter locally if there is a search term
            if (!term || 
                (user.displayName && user.displayName.toLowerCase().includes(term)) || 
                (user.email && user.email.toLowerCase().includes(term))) {
              usersFound.push(user);
            }
          }
        });
        return usersFound;
      } catch (err) {
        console.error('Error searching users in firestore:', err);
        return [];
      }
    } else {
      // Demo Mode Search (Searches mock contacts)
      const demoContacts = JSON.parse(localStorage.getItem('happichat_demo_contacts') || '[]');
      const newRegList = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
      
      const allSearchable = [
        ...demoContacts,
        ...newRegList.map(u => u.profile)
      ].filter(u => u.uid !== currentUser.uid);

      if (!term) return allSearchable;

      return allSearchable.filter(
        user =>
          (user.displayName && user.displayName.toLowerCase().includes(term)) ||
          (user.email && user.email.toLowerCase().includes(term))
      );
    }
  };

  // DELETE CONTACT (Demo Mode)
  const deleteContactLocally = (uid) => {
    const contacts = JSON.parse(localStorage.getItem('happichat_demo_contacts') || '[]');
    const updatedContacts = contacts.filter(c => c.uid !== uid);
    localStorage.setItem('happichat_demo_contacts', JSON.stringify(updatedContacts));
    
    const dbUsers = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
    const updatedDbUsers = dbUsers.filter(u => u.profile?.uid !== uid && u.uid !== uid);
    localStorage.setItem('happichat_demo_users_db', JSON.stringify(updatedDbUsers));
  };

  // CREATE OR GET EXISTING CHAT
  const createChat = async (otherUser) => {
    if (!currentUser) return null;

    // Check if chat already exists
    const existing = chats.find(
      (c) => c.participants.includes(currentUser.uid) && c.participants.includes(otherUser.uid)
    );

    if (existing) {
      setActiveChat(existing);
      return existing;
    }

    if (!isDemoMode) {
      // Live Firebase Chat Creation
      try {
        const sortedIds = [currentUser.uid, otherUser.uid].sort();
        const chatId = `${sortedIds[0]}_${sortedIds[1]}`;
        const chatRef = doc(db, 'chats', chatId);

        const newChat = {
          id: chatId,
          participants: [currentUser.uid, otherUser.uid],
          createdAt: serverTimestamp(),
          unreadCount: {
            [currentUser.uid]: 0,
            [otherUser.uid]: 0
          },
          typing: {
            [currentUser.uid]: false,
            [otherUser.uid]: false
          },
          lastMessage: {
            text: 'Conversation started',
            senderId: currentUser.uid,
            timestamp: serverTimestamp(),
            status: 'read'
          }
        };

        await setDoc(chatRef, newChat);
        
        // Also add first system message
        await addDoc(collection(db, 'chats', chatId, 'messages'), {
          senderId: 'system',
          text: 'Conversation started',
          timestamp: serverTimestamp(),
          status: 'read'
        });

        // Add recipient profile detail statically for state initialization
        const resolvedChat = { ...newChat, recipient: otherUser };
        setActiveChat(resolvedChat);
        return resolvedChat;
      } catch (err) {
        console.error('Error creating chat in Firestore:', err);
        return null;
      }
    } else {
      // Demo Mode Chat Creation
      const chatId = `chat_${currentUser.uid}_${otherUser.uid}`;
      const newChat = {
        id: chatId,
        participants: [currentUser.uid, otherUser.uid],
        unreadCount: {
          [currentUser.uid]: 0,
          [otherUser.uid]: 0
        },
        typing: {
          [currentUser.uid]: false,
          [otherUser.uid]: false
        },
        lastMessage: {
          text: 'Conversation started',
          senderId: currentUser.uid,
          timestamp: new Date().toISOString(),
          status: 'read'
        }
      };

      // Set empty messages database
      localStorage.setItem(`happichat_demo_messages_${chatId}`, JSON.stringify([
        {
          id: `msg_start_${chatId}`,
          senderId: 'system',
          text: 'Conversation started',
          timestamp: new Date().toISOString(),
          status: 'read'
        }
      ]));

      // Update chats list in LocalStorage
      const userChatsKey = `happichat_demo_chats_${currentUser.uid}`;
      const localChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
      localChats.push(newChat);
      localStorage.setItem(userChatsKey, JSON.stringify(localChats));

      // Do the same for other user just in case we need it to update
      const otherChatsKey = `happichat_demo_chats_${otherUser.uid}`;
      const otherChats = JSON.parse(localStorage.getItem(otherChatsKey) || '[]');
      otherChats.push(newChat);
      localStorage.setItem(otherChatsKey, JSON.stringify(otherChats));

      const resolvedChat = { ...newChat, recipient: otherUser };
      setActiveChat(resolvedChat);
      setChats(prev => [resolvedChat, ...prev]);
      return resolvedChat;
    }
  };

  // DELETE CHAT
  const deleteChat = async (chatId) => {
    if (!currentUser) return;
    
    if (!isDemoMode) {
      try {
        const messagesRef = collection(db, 'chats', chatId, 'messages');
        const snapshot = await getDocs(messagesRef);
        
        const batch = writeBatch(db);
        snapshot.docs.forEach((docSnap) => {
          batch.delete(docSnap.ref);
        });
        
        const chatRef = doc(db, 'chats', chatId);
        batch.delete(chatRef);
        
        await batch.commit();
        
      } catch (error) {
        console.error('Error deleting chat:', error);
      }
    } else {
      // Demo Mode
      const userChatsKey = `happichat_demo_chats_${currentUser.uid}`;
      const demoChats = JSON.parse(localStorage.getItem(userChatsKey) || '[]');
      const updatedChats = demoChats.filter(c => c.id !== chatId);
      localStorage.setItem(userChatsKey, JSON.stringify(updatedChats));
      
      localStorage.removeItem(`happichat_demo_messages_${chatId}`);
    }
    
    if (activeChat?.id === chatId) {
      setActiveChat(null);
    }
    
    setChats(prev => prev.filter(c => c.id !== chatId));
  };

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        messages,
        loadingChats,
        loadingMessages,
        hasMoreMessages,
        typingUsers,
        selectChat: setActiveChat,
        sendMessage,
        setTypingState,
        searchUsers,
        createChat,
        deleteChat,
        deleteContactLocally,
        loadMoreMessages
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
