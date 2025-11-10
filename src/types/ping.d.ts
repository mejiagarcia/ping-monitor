/**
 * Type declarations for the 'ping' npm package
 * Since the package doesn't include TypeScript definitions
 */

declare module "ping" {
  export interface PingConfig {
    numeric?: boolean;
    timeout?: number;
    min_reply?: number;
    v6?: boolean;
    sourceAddr?: string;
    packetSize?: number;
    extra?: string[];
  }

  export interface PingResponse {
    host: string;
    alive: boolean;
    output: string;
    time: string | number;
    times: string[];
    min: string;
    max: string;
    avg: string;
    stddev: string;
    packetLoss: string;
    numeric_host: string;
  }

  export namespace promise {
    export function probe(
      host: string,
      config?: PingConfig
    ): Promise<PingResponse>;
  }

  export namespace sys {
    export function probe(
      host: string,
      callback: (isAlive: boolean, error?: Error) => void,
      config?: PingConfig
    ): void;
  }
}
