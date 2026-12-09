"use client"; 

import { useState } from 'react';
import Link from "next/link";
import Image from "next/image";
import { useRouter } from 'next/navigation';
import { auth, 
  createUserWithEmailAndPassword,
  googleProvider,
  signInWithPopup,
  signOut
} from '../../../initializeFirebase'; 
import { GraduationCap, School } from "lucide-react"; 
import styles from '../auth.module.css'; 
import { updateProfile } from "firebase/auth";
import { validateEmail, validatePassword, validateUsername } from '../../../services/validation'; 
import { FirebaseError } from "firebase/app";

export default function SignUpPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student'); 
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    // --- VALIDATION START ---
    
    // 1. Validate Username
    const usernameError = validateUsername(username);
    if (usernameError) {
      setError(usernameError);
      setIsLoading(false);
      return;
    }

    // 2. Validate Email
    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      setIsLoading(false);
      return;
    }

    // 3. Validate Password Match
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    // 4. Validate Password Complexity (Min 6 chars)
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      setIsLoading(false);
      return;
    }
    // --- VALIDATION END ---

    try {
      let userCredential;
      try {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
      } catch (firebaseError: any) {
        if (firebaseError.code === "auth/email-already-in-use") {
          setError("This email is already in use.");
        } else {
          setError(firebaseError.message || "Sign-up failed.");
        }
        setIsLoading(false);
        return;
      }

      const user = userCredential.user;

      await updateProfile(user, {
        displayName: username
      });

      const idToken = await user.getIdToken();

      const response = await fetch("http://localhost:5261/api/users/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          username: username,
          email: user.email,
          role: role.toUpperCase(), 
          firebaseId: user.uid 
        }),
      });

      if (!response.ok) {
        let errorMessage = "Failed to create user profile on server.";
        try {
          const errorData = await response.json();
          if (errorData?.message) errorMessage = errorData.message;
        } catch (jsonError) {
          console.error("Backend response could not be parsed:", jsonError);
        }
        setError(errorMessage);
        setIsLoading(false);
        return;
      }

      if (role === 'teacher') {
        router.push("/teacher-dashboard");
      } else {
        router.push("/dashboard");
      }

    } catch (error: any) {
      console.error("Unexpected error in handleSignUp:", error);
      setError(error.message || "An unexpected error occurred.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);

    setIsGoogleLoading(true);

    try {
      const result = await signInWithPopup(
        auth,
        googleProvider
      );

      const user = result.user;
      const googleUsername =
        username.trim() ||
        user.displayName?.trim() ||
        user.email?.split("@")[0] ||
        "User";

      if (!user.email) {
        throw new Error("Google account email is unavailable.");
      }

      const idToken = await user.getIdToken();

      // Check if the Memora profile already exists.
      const existingResponse = await fetch(
        `http://localhost:5261/api/users/${user.uid}`,
        {
          headers: {
            Authorization: `Bearer ${idToken}`
          }
        }
      );

      if (existingResponse.ok) {
        const existingUser = await existingResponse.json();
        const existingRole = existingUser.role?.toUpperCase();

        if (existingRole === "TEACHER") {
          router.push("/teacher-dashboard");
        } else if (existingRole === "STUDENT") {
          router.push("/dashboard");
        } else {
          throw new Error("Invalid existing user role.");
        }

        return;
      }

      if (existingResponse.status !== 404) {
        throw new Error("Unable to verify existing account.");
      }

      // Create a new Memora profile.
      const response = await fetch(
        "http://localhost:5261/api/users/create",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`
          },
          body: JSON.stringify({
            username: googleUsername,
            email: user.email,
            role: role.toUpperCase(),
            firebaseId: user.uid
          })
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.message || "Failed to create Memora profile."
        );
      }

      await updateProfile(user, {
        displayName: googleUsername
      });

      router.push(
        role === "teacher"
          ? "/teacher-dashboard"
          : "/dashboard"
      );

    } catch (err) {
      if (auth.currentUser) {
        await signOut(auth).catch(() => {});
      }

      if (err instanceof FirebaseError) {
        if (err.code === "auth/popup-closed-by-user") {
          setError("Google registration was cancelled.");
        } else if (
          err.code === "auth/account-exists-with-different-credential"
        ) {
          setError("Please use your original login method.");
        } else {
          setError("Google registration failed. Please try again.");
        }
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Google registration failed."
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
          <div className={`${styles.authCard} ${styles.signupCard}`}>
            
            {/* LEFT SIDE */}
            <div className={styles.formSection}>
              <form className={styles.formContainer} onSubmit={handleSignUp}>
                <h2 className={styles.signupHeading}>
                  Create Account
                </h2>
                
                {error && <p className={styles.error}>{error}</p>}

                {/* Role Selector */}
                <div style={{ 
                  display: 'flex', 
                  gap: '10px', 
                  marginBottom: '15px', 
                  background: '#f0c9ff', 
                  padding: '5px', 
                  borderRadius: '10px' 
                }}>
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    style={{
                      flex: 1,
                      padding: '8px',
                      border: 'none',
                      borderRadius: '8px',
                      background: role === 'student' ? '#4a1942' : 'transparent',
                      color: role === 'student' ? 'white' : '#4a1942',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px'
                    }}
                  >
                    <GraduationCap size={18} /> Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    style={{
                      flex: 1,
                      padding: '8px',
                      border: 'none',
                      borderRadius: '8px',
                      background: role === 'teacher' ? '#4a1942' : 'transparent',
                      color: role === 'teacher' ? 'white' : '#4a1942',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px'
                    }}
                  >
                    <School size={18} /> Teacher
                  </button>
                </div>

                <input
                  type="text"
                  placeholder="Username"
                  className={styles.input}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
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
                <input
                  type="password"
                  placeholder="Confirm Password"
                  className={styles.input}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />

                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  marginTop: '10px',
                  width: '100%'
                }}>
                  <button
                    type="submit"
                    className={styles.signupSubmitButton}
                    disabled={isLoading || isGoogleLoading}
                  >
                    {isLoading ? "Creating..." : "Sign Up"}
                  </button>
                </div>

                <div className={styles.googleSection}>
                  <div className={styles.authDivider}>
                    <span>or register with</span>
                  </div>

                  <button
                    type="button"
                    className={styles.googleButton}
                    onClick={handleGoogleSignUp}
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
                      : "Sign Up with Google"}
                  </button>

                  <p className={styles.googleHint}>
                    Select your role to register with Google.
                  </p>
                </div>

                <div style={{textAlign: 'center', marginTop: '5px', fontSize: '14px', color: '#555'}}>
                  Already have an account? <Link href="/login" style={{color: '#d16d6d', fontWeight: 'bold', textDecoration: 'none'}}>Login</Link>
                </div>
              </form>
            </div>

            {/* RIGHT SIDE */}
            <div className={styles.imageSection}>
              <Image 
                src="/1.svg" 
                alt="Sign Up Visual" 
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