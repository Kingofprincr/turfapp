/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDuQYDgJptg4DLdAkNWLe5x6UQFabF-WHQ",
  authDomain: "sample-firebase-ai-app-90991.firebaseapp.com",
  projectId: "sample-firebase-ai-app-90991",
  storageBucket: "sample-firebase-ai-app-90991.firebasestorage.app",
  messagingSenderId: "733580119632",
  appId: "1:733580119632:web:d69e8ecc6b8bd66119cb55"
};

const app = initializeApp(firebaseConfig);

// Get Firestore with the custom database ID provided in the configuration
export const db = getFirestore(app, "ai-studio-43f14f92-da0a-4ae3-8eb6-9bb5efc29172");

/**
 * Recursively cleans an object by removing properties that are `undefined`.
 * This prevents Firestore from throwing "Function setDoc() called with invalid data" errors.
 */
export function cleanDoc<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => cleanDoc(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const val = obj[key];
        if (val !== undefined) {
          cleaned[key] = cleanDoc(val);
        }
      }
    }
    return cleaned as T;
  }
  return obj;
}

