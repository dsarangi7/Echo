/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MYMEMORY_CONTACT?: string;
}

interface ImportMetaEnv {
  /** "1" in the Capacitor build, which bundles Whisper base. */
  readonly VITE_ECHO_ACCURATE?: string;
  /** "1" only in the build for the iPhone simulator test. */
  readonly VITE_SELFTEST?: string;
}
