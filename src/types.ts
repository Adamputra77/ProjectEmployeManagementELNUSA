export interface Employee {
  id: string;
  name: string;
  department: string;
  qr_code: string;
}

export type LogType = 'IN' | 'OUT';

export interface AttendanceLog {
  id: string;
  employeeId: string;
  timestamp: number;
  type: LogType;
}

export interface DailyStats {
  totalIn: number; // Unique individuals who entered today
  currentOut: number; // People currently outside
  pob: number; // People on board (currently inside)
}
