/**
 * Represents the quality category of the internet connection
 */
export enum ConnectionCategory {
  EXCELLENT = "excelente",
  ACCEPTABLE = "aceptable",
  DANGEROUS = "peligroso",
  LAG = "lag",
  BAD = "feo",
  UNKNOWN = "desconocido",
}

/**
 * Result of categorizing a ping measurement
 */
export interface CategoryResult {
  label: string;
  category: ConnectionCategory;
}

/**
 * Status update sent to the renderer process
 */
export interface StatusUpdate {
  label: string;
  category: ConnectionCategory;
  average: string;
}

/**
 * Color mapping for connection categories
 */
export interface ColorMap {
  [key: string]: string;
}

/**
 * Ping response from the ping library
 */
export interface PingResponse {
  host: string;
  alive: boolean;
  time: string | number;
  min: string;
  max: string;
  avg: string;
  packetLoss: string;
}

/**
 * Configuration for the ping monitor
 */
export interface PingMonitorConfig {
  maxRecords: number;
  pingInterval: number;
  pingHost: string;
  pingTimeout: number;
}
