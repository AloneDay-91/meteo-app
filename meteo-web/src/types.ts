export interface SensorReading {
  label: string;
  temperature: number | "--";
  humidity: number | "--";
  pressure: number | "--";
  gas_resistance: number | "--";
  /** Air-quality index from 0 (pure air) to 500 (very polluted), computed by the server. */
  iaq: number | "--";
  iaq_text: string;
  iaq_color: string;
}

export interface LatestReadings {
  sensor1: SensorReading;
  sensor2: SensorReading;
}

export interface SensorMetrics {
  temperature: number;
  humidity: number;
  pressure: number;
  gas_resistance: number;
}

/** A stored reading: the four sensor values plus the IAQ index derived from them. */
export interface MeasurementMetrics extends SensorMetrics {
  iaq: number;
}

export interface DailyHistoryPoint {
  date: string;
  sensor1: SensorMetrics;
  sensor2: SensorMetrics;
}

export type SensorHistory = DailyHistoryPoint[];

export interface Measurement {
  timestamp: string;
  sensor1: MeasurementMetrics;
  sensor2: MeasurementMetrics;
}

export type Measurements = Measurement[];
