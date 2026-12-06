import React from "react";

const isSignedIn = process.env.TEST_SIGNED_IN === "true";

export const AuthProvider = ({ children }: { children: React.ReactNode }) =>
  React.createElement(React.Fragment, null, children);

export function useAuth() {
  return {
    isLoaded: true,
    isSignedIn,
    userId: isSignedIn ? "test-user" : null,
    session: isSignedIn ? { access_token: "test-token", user: { id: "test-user" } } : null,
    getToken: jest.fn(async () => "test-token"),
    signOut: jest.fn(async () => {}),
  };
}

export function useUser() {
  return {
    isLoaded: true,
    isSignedIn,
    user: isSignedIn
      ? {
          id: "test-user",
          email: "test@example.com",
          firstName: "Tester",
          lastName: null,
          fullName: "Tester",
          username: "tester",
          imageUrl: undefined,
          primaryEmailAddress: { emailAddress: "test@example.com" },
        }
      : null,
  };
}
