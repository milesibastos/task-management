/// <reference types="jest" />

// Global type definitions for Jest environment
declare global {
  namespace jest {
    interface Matchers<R> {
      toHaveProperty(property: string): R;
      toContain(expected: string): R;
      toBeGreaterThan(expected: number): R;
      toMatchObject(expected: object): R;
    }
  }
}

export {};
