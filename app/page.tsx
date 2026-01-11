"use client";
import React from "react";

export default function Home() {
  function handleGoogleSignIn() {
    // Redirect to your Google OAuth endpoint
    window.location.href = "/api/v1/auth/google";
  }

  return (
    <div>
      Home
      <button
        onClick={handleGoogleSignIn}
        style={{
          padding: "0.75rem 1.5rem",
          background: "#4285F4",
          color: "white",
          border: "none",
          borderRadius: "4px",
          fontWeight: "bold",
          cursor: "pointer",
          marginTop: "2rem",
        }}
      >
        Sign in with Google
      </button>
    </div>
  );
}
