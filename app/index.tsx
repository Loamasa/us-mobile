import { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/config/firebase';
import ensureGuestProfile from '@/features/auth/ensureGuestProfile';

/**
 * Auth gate. Signed in → map; signed out → onboarding.
 * In dev the root layout's auto-sign-in (ensureDevUser) completes before this
 * renders, so dev builds land on the map as before. In a production build no
 * auto-sign-in exists — real users must pass through onboarding/auth.
 */
export default function Index() {
    const [user, setUser] = useState(() => auth.currentUser);
    const [resolved, setResolved] = useState(() => auth.currentUser !== null);

    // A restored guest session whose sign-in was interrupted has no profile yet:
    // finish it here, or send the guest back to sign-in to retry.
    const [guestReady, setGuestReady] = useState<boolean | null>(null);

    useEffect(() => {
        let authChange = 0;
        const unsubscribe = onAuthStateChanged(auth, (u) => {
            const change = ++authChange;
            setUser(u);
            setResolved(true);
            setGuestReady(null);
            if (u?.isAnonymous) {
                const isCurrent = () => authChange === change && auth.currentUser?.uid === u.uid;
                ensureGuestProfile(db, u.uid).then(
                    () => {
                        if (isCurrent()) setGuestReady(true);
                    },
                    (e) => {
                        if (!isCurrent()) return;
                        console.warn('Guest setup failed:', e);
                        // Offline launch: Firestore has no cache yet, so even a set-up guest
                        // fails here. Let them in; the next online launch finishes setup.
                        setGuestReady(e?.code === 'unavailable');
                    }
                );
            }
        });
        return () => {
            authChange++;
            unsubscribe();
        };
    }, []);

    if (user?.isAnonymous && guestReady === false) {
        return <Redirect href={{ pathname: '/(auth)/signin', params: { guestSetupFailed: '1' } }} />;
    }

    if (!resolved || (user?.isAnonymous && guestReady === null)) {
        return (
            <View className="flex-1 bg-void items-center justify-center">
                <ActivityIndicator size="large" color="#2E5CFF" />
            </View>
        );
    }

    return <Redirect href={user ? '/(tabs)/map' : '/(auth)/onboarding'} />;
}
