import React, { createContext, useContext } from "react";

// Only Android stack panels supply a native competing-gesture boundary.
type Boundary = React.ComponentType<{ children: React.ReactElement }>;
export const InputBoundary = createContext<Boundary | null>(null);

export function InputGesture({ children }: { children: React.ReactElement }) {
  const NativeBoundary = useContext(InputBoundary);
  return NativeBoundary ? <NativeBoundary>{children}</NativeBoundary> : children;
}
