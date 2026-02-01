import { describe, it, expect, beforeEach, vi } from 'vitest';

// Example test file - delete after understanding the structure
describe('Utils Functions', () => {
  it('should have test setup working', () => {
    expect(true).toBe(true);
  });

  describe('Math operations', () => {
    it('should add numbers correctly', () => {
      const add = (a: number, b: number) => a + b;
      expect(add(2, 3)).toBe(5);
    });

    it('should multiply numbers correctly', () => {
      const multiply = (a: number, b: number) => a * b;
      expect(multiply(3, 4)).toBe(12);
    });
  });

  describe('String operations', () => {
    it('should capitalize string', () => {
      const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);
      expect(capitalize('hello')).toBe('Hello');
    });

    it('should trim whitespace', () => {
      expect('  hello  '.trim()).toBe('hello');
    });
  });
});
