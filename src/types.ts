export interface ColumnStats {
  name: string;
  type: 'number' | 'string' | 'boolean' | 'date' | 'unknown';
  count: number;
  unique: number;
  nullCount: number;
  min?: number;
  max?: number;
  mean?: number;
  sum?: number;
  topValues?: { value: string; count: number }[];
  distribution?: { range: string; count: number }[];
}

export interface DatasetStats {
  rowCount: number;
  columnCount: number;
  columns: ColumnStats[];
  preview: any[];
}
