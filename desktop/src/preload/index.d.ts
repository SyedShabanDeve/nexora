import type { NexoraBridge } from "../shared/types";

declare global {
  interface Window {
    nexora: NexoraBridge;
  }
}

export {};
