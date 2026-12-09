"use client"; 

import { useState } from 'react';
import Link from "next/link";
import Image from "next/image"; 
import { useRouter } from 'next/navigation';
import { auth, 
  signInWithEmailAndPassword, 
  googleProvider,
  signInWithPopup,
  signOut } from '../../../initializeFirebase'; 
import { validateEmail } from '../../../services/validation';
import styles from '../auth.module.css'; 

import { FirebaseError } from "firebase/app";

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError(null); 
    setIsLoading(true);

    if (!email || !password) {
      setError("Please enter both email and password.");
      setIsLoading(false);
      return;
    }

    const emailFormatError = validateEmail(email);
    if (emailFormatError) {
        setError(emailFormatError);
        setIsLoading(false);
        return;
    }

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const idToken = await user.getIdToken();

      const response = await fetch(`http://localhost:5261/api/users/${user.uid}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        const userRole = userData.role?.toUpperCase(); 

        if (userRole === 'TEACHER') {
          router.push("/teacher-dashboard");
        } else {
          router.push("/dashboard"); 
        }
      } else {
        console.warn("Could not fetch user role, defaulting to student dashboard");
        router.push("/dashboard");
      }

    } catch (firebaseError: any) {
      console.error("Login failed:", firebaseError.code);
      if (firebaseError.code === 'auth/invalid-credential') {
         setError("Invalid email or password.");
      } else {
         setError("Login failed. Please try again.");
      }
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setIsGoogleLoading(true);

    try {
      const result = await signInWithPopup(
        auth,
        googleProvider
      );

      const user = result.user;
      const idToken = await user.getIdToken();

      const response = await fetch(
        `http://localhost:5261/api/users/${user.uid}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${idToken}`
          }
        }
      );

      if (response.status === 404) {
        await signOut(auth);

        setError(
          "No Memora profile found. Please sign up with Google first."
        );

        return;
      }

      if (!response.ok) {
        throw new Error("Unable to retrieve user profile.");
      }

      const userData = await response.json();
      const role = userData.role?.toUpperCase();

      if (role === "TEACHER") {
        router.push("/teacher-dashboard");
      } else if (role === "STUDENT") {
        router.push("/dashboard");
      } else {
        throw new Error("Invalid user role.");
      }

    } catch (err) {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }

      if (err instanceof FirebaseError) {
        if (err.code === "auth/popup-closed-by-user") {
          setError("Google sign-in was cancelled.");
        } else if (
          err.code === "auth/account-exists-with-different-credential"
        ) {
          setError(
            "An account already exists. Please use your original login method."
          );
        } else if (err.code === "auth/popup-blocked") {
          setError("Please allow popups in your browser.");
        } else {
          setError("Google sign-in failed. Please try again.");
        }
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Google sign-in failed."
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className={styles.layoutContainer}>
      
      <div className={styles.mainContent}>
        <div className={styles.pageWrapper}>
          <div className={styles.authCard}>
            
            {/* LEFT SIDE */}
            <div className={styles.formSection}>
              <form className={styles.formContainer} onSubmit={handleLogin}>
                <h2 style={{ color: '#4a1942', marginBottom: '1rem' }}>Welcome Back!</h2>
                {error && <p className={styles.error}>{error}</p>}

                <input
                  type="email"
                  placeholder="Email"
                  className={styles.input}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <input
                  type="password"
                  placeholder="Password"
                  className={styles.input}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                
                <Link href="/forgot-p" className={styles.forgotPassword}>
                  Forgot Password?
                </Link>
                
                <button type="submit" className={styles.submitButton} disabled={isLoading || isGoogleLoading}>
                  {isLoading ? "Logging in..." : "Login"}
                </button>

                <div className={styles.authDivider}>
                  <span>or continue with</span>
                </div>

                <button
                  type="button"
                  className={styles.googleButton}
                  onClick={handleGoogleLogin}
                  disabled={isLoading || isGoogleLoading}
                >
                  <Image
                    src="/google.svg"
                    alt=""
                    width={20}
                    height={20}
                  />

                  {isGoogleLoading
                    ? "Connecting to Google..."
                    : "Continue with Google"}
                </button>
                
                <div style={{textAlign: 'center', marginTop: '20px', fontSize: '14px', color: '#555'}}>
                  Don't have an account? <Link href="/signup" style={{color: '#d16d6d', fontWeight: 'bold', textDecoration: 'none'}}>Sign Up</Link>
                </div>
              </form>
            </div>

            {/* RIGHT SIDE */}
            <div className={styles.imageSection}>
              <Image 
                src="/1.svg" 
                alt="Login Visual" 
                width={500} 
                height={500} 
                className={styles.heroImage}
                priority
              />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}