import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile as fbUpdateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isDemoMode } from '../services/firebase';

const AuthContext = createContext();

// Mock initial data for Demo Mode
const MOCK_CONTACTS = [
  {
    uid: 'alex_mercer',
    displayName: 'Alex Mercer',
    email: 'alex@example.com',
    photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    status: 'Coding is life 💻',
    online: true,
    lastSeen: new Date().toISOString()
  },
  {
    uid: 'sarah_connor',
    displayName: 'Sarah Connor',
    email: 'sarah@example.com',
    photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    status: 'Protecting the future 🛡️',
    online: true,
    lastSeen: new Date().toISOString()
  },
  {
    uid: 'david_attenborough',
    displayName: 'David Attenborough',
    email: 'david@example.com',
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    status: 'Exploring the natural world 🌿',
    online: false,
    lastSeen: new Date(Date.now() - 3600000 * 2).toISOString() // 2 hours ago
  },
  {
    uid: 'maya_lin',
    displayName: 'Maya Lin',
    email: 'maya@example.com',
    photoURL: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
    status: 'Design is thinking made visual 📐',
    online: true,
    lastSeen: new Date().toISOString()
  }
];

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize Auth State Listener
  useEffect(() => {
    if (!isDemoMode) {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          // Fetch Firestore details
          try {
            const userDocRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            
            let userData = {
              uid: user.uid,
              displayName: user.displayName,
              email: user.email,
              photoURL: user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
              status: 'Hey there! I am using Happi Chat.',
              online: true,
              lastSeen: new Date()
            };

            if (userDoc.exists()) {
              userData = { ...userData, ...userDoc.data() };
            } else {
              // Create user in Firestore
              await setDoc(userDocRef, {
                uid: user.uid,
                displayName: user.displayName,
                email: user.email,
                photoURL: userData.photoURL,
                status: userData.status,
                online: true,
                lastSeen: serverTimestamp()
              });
            }
            
            // Set online status in firestore
            await updateDoc(userDocRef, {
              online: true,
              lastSeen: serverTimestamp()
            });

            setCurrentUser(userData);
          } catch (error) {
            console.error('Error fetching/syncing user document:', error);
          }
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });

      return unsubscribe;
    } else {
      // Demo Mode Initializer
      let savedUser = localStorage.getItem('happichat_demo_user');
      if (!savedUser) {
        // Auto-login Guest on launch to bypass Login/SignUp screens
        const defaultUser = {
          uid: 'demo_user_123',
          displayName: 'Verde Guest',
          email: 'demo@happichat.com',
          photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
          status: 'Guest Account. Feel free to explore!',
          online: true,
          lastSeen: new Date().toISOString()
        };
        localStorage.setItem('happichat_demo_user', JSON.stringify(defaultUser));
        savedUser = JSON.stringify(defaultUser);
      }

      setCurrentUser(JSON.parse(savedUser));
      
      // Initialize mock contacts in localStorage if they don't exist
      if (!localStorage.getItem('happichat_demo_contacts')) {
        localStorage.setItem('happichat_demo_contacts', JSON.stringify(MOCK_CONTACTS));
      }
      
      setLoading(false);
    }
  }, []);

  // SIGN UP
  const signUp = async (email, password, displayName, photoURL) => {
    const avatar = photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(displayName)}`;
    if (!isDemoMode) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await fbUpdateProfile(user, {
        displayName,
        photoURL: avatar
      });

      const userData = {
        uid: user.uid,
        displayName,
        email,
        photoURL: avatar,
        status: 'Hey there! I am using Happi Chat.',
        online: true,
        lastSeen: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName,
        email,
        photoURL: avatar,
        status: userData.status,
        online: true,
        lastSeen: serverTimestamp()
      });

      setCurrentUser(userData);
      return user;
    } else {
      // Mock Sign Up
      const mockUid = 'demo_' + Date.now();
      const mockUser = {
        uid: mockUid,
        displayName,
        email,
        photoURL: avatar,
        status: 'Hey there! I am using Happi Chat (Demo Mode).',
        online: true,
        lastSeen: new Date().toISOString()
      };

      // Store in users list in localStorage
      const usersList = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
      if (usersList.some(u => u.email === email)) {
        throw new Error('Email already in use in Demo database.');
      }

      usersList.push({ email, password, profile: mockUser });
      localStorage.setItem('happichat_demo_users_db', JSON.stringify(usersList));
      localStorage.setItem('happichat_demo_user', JSON.stringify(mockUser));
      setCurrentUser(mockUser);
      return mockUser;
    }
  };

  // LOGIN
  const login = async (email, password) => {
    if (!isDemoMode) {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      // State is updated by onAuthStateChanged
      return userCredential.user;
    } else {
      // Mock Login
      const usersList = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
      const matched = usersList.find(u => u.email === email && u.password === password);
      
      if (matched) {
        const loggedInUser = { ...matched.profile, online: true };
        localStorage.setItem('happichat_demo_user', JSON.stringify(loggedInUser));
        setCurrentUser(loggedInUser);
        return loggedInUser;
      } else {
        // Let them log in with a temporary account if it's the demo email
        const demoContacts = JSON.parse(localStorage.getItem('happichat_demo_contacts') || '[]');
        const contactMatch = demoContacts.find(c => c.email === email);
        if (contactMatch) {
          throw new Error('This contact is a simulated AI peer. Please create a new account to log in.');
        }
        
        // Auto create or check default credentials
        if (email === 'demo@happichat.com' && password === 'password') {
          const defaultUser = {
            uid: 'demo_user_123',
            displayName: 'Verde Guest',
            email: 'demo@happichat.com',
            photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            status: 'Guest Account. Feel free to explore!',
            online: true,
            lastSeen: new Date().toISOString()
          };
          localStorage.setItem('happichat_demo_user', JSON.stringify(defaultUser));
          setCurrentUser(defaultUser);
          return defaultUser;
        }
        
        throw new Error('Invalid email or password. Hint: Use demo@happichat.com / password, or Sign Up.');
      }
    }
  };

  // LOGOUT
  const logout = async () => {
    if (!isDemoMode && currentUser) {
      try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
          online: false,
          lastSeen: serverTimestamp()
        });
      } catch (e) {
        console.error('Error writing logout state to Firestore:', e);
      }
      await signOut(auth);
    } else if (isDemoMode && currentUser) {
      const updatedUser = { ...currentUser, online: false, lastSeen: new Date().toISOString() };
      localStorage.setItem('happichat_demo_user', JSON.stringify(updatedUser));
      setCurrentUser(null);
      localStorage.removeItem('happichat_demo_user');
    }
  };

  // UPDATE PROFILE
  const updateProfile = async (displayName, photoURL, status) => {
    if (!isDemoMode && currentUser) {
      const user = auth.currentUser;
      if (user) {
        await fbUpdateProfile(user, { displayName, photoURL });
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, {
          displayName,
          photoURL,
          status
        });
        setCurrentUser(prev => ({
          ...prev,
          displayName,
          photoURL,
          status
        }));
      }
    } else if (isDemoMode && currentUser) {
      const updated = {
        ...currentUser,
        displayName,
        photoURL,
        status
      };
      
      // Update logged in state
      localStorage.setItem('happichat_demo_user', JSON.stringify(updated));
      setCurrentUser(updated);

      // Update in db list
      const usersList = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
      const index = usersList.findIndex(u => u.profile.uid === currentUser.uid);
      if (index !== -1) {
        usersList[index].profile = updated;
        localStorage.setItem('happichat_demo_users_db', JSON.stringify(usersList));
      }
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, signUp, login, logout, updateProfile, loading, isDemoMode }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
