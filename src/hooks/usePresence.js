import { useEffect } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db, isDemoMode } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export function usePresence() {
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser) return;

    const userDocRef = !isDemoMode ? doc(db, 'users', currentUser.uid) : null;

    const setOnlineStatus = async (online) => {
      if (!isDemoMode && userDocRef) {
        try {
          await updateDoc(userDocRef, {
            online: online,
            lastSeen: serverTimestamp()
          });
        } catch (err) {
          console.error('Error updating presence in Firestore:', err);
        }
      } else if (isDemoMode) {
        // Update LocalStorage status
        const demoUser = JSON.parse(localStorage.getItem('happichat_demo_user'));
        if (demoUser && demoUser.uid === currentUser.uid) {
          demoUser.online = online;
          demoUser.lastSeen = new Date().toISOString();
          localStorage.setItem('happichat_demo_user', JSON.stringify(demoUser));
        }

        // Update in users database list
        const usersList = JSON.parse(localStorage.getItem('happichat_demo_users_db') || '[]');
        const idx = usersList.findIndex(u => u.profile.uid === currentUser.uid);
        if (idx !== -1) {
          usersList[idx].profile.online = online;
          usersList[idx].profile.lastSeen = new Date().toISOString();
          localStorage.setItem('happichat_demo_users_db', JSON.stringify(usersList));
        }
      }
    };

    // 1. Initial online trigger
    setOnlineStatus(true);

    // 2. Setup periodic heartbeat (updates every 30 seconds)
    const heartbeat = setInterval(() => {
      setOnlineStatus(true);
    }, 30000);

    // 3. Page visibility change handler
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setOnlineStatus(true);
      } else {
        setOnlineStatus(false);
      }
    };

    // 4. Focus / Blur triggers
    const handleFocus = () => setOnlineStatus(true);
    const handleBlur = () => setOnlineStatus(false);

    // 5. Browser close / tab close handler
    const handleBeforeUnload = () => {
      // In firestore, beforeunload is synchronous so we perform a quick update
      setOnlineStatus(false);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      
      // Clean up to offline when unmounted
      setOnlineStatus(false);
    };
  }, [currentUser]);
}
