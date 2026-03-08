import express from 'express';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import * as xlsx from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const upload = multer({ storage: multer.memoryStorage() });

// Types for our stats
interface ColumnStats {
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
  distribution?: { range: string; count: number }[]; // For histograms
}

interface DatasetStats {
  rowCount: number;
  columnCount: number;
  columns: ColumnStats[];
  preview: any[]; // First 5 rows
}

// Helper to determine type
function determineType(value: any): 'number' | 'string' | 'boolean' | 'date' | 'unknown' {
  if (value === null || value === undefined || value === '') return 'unknown';
  if (!isNaN(Number(value)) && value.trim && value.trim() !== '') return 'number';
  if (typeof value === 'number') return 'number';
  if (String(value).toLowerCase() === 'true' || String(value).toLowerCase() === 'false') return 'boolean';
  if (!isNaN(Date.parse(value))) return 'date';
  return 'string';
}

function processData(results: any[], res: any) {
    try {
        if (results.length === 0) {
          res.json({ rowCount: 0, columnCount: 0, columns: [], preview: [] });
          return;
        }

        const headers = Object.keys(results[0]);
        const rowCount = results.length;
        const columnStats: ColumnStats[] = [];

        headers.forEach((header) => {
          const values = results.map((row) => row[header]);
          const nonNullValues = values.filter((v) => v !== null && v !== undefined && v !== '');
          
          // Determine type based on majority of non-null values (simple heuristic)
          // Check first 100 non-nulls or all if less
          const sampleSize = Math.min(nonNullValues.length, 100);
          const sample = nonNullValues.slice(0, sampleSize);
          
          let type: 'number' | 'string' | 'boolean' | 'date' | 'unknown' = 'string';
          if (sample.length > 0) {
             const typeCounts = sample.reduce((acc, val) => {
               const t = determineType(val);
               acc[t] = (acc[t] || 0) + 1;
               return acc;
             }, {} as Record<string, number>);
             
             // If > 80% are numbers, treat as number
             if ((typeCounts['number'] || 0) / sampleSize > 0.8) type = 'number';
             else if ((typeCounts['boolean'] || 0) / sampleSize > 0.8) type = 'boolean';
             else if ((typeCounts['date'] || 0) / sampleSize > 0.8) type = 'date';
          }

          const stats: ColumnStats = {
            name: header,
            type,
            count: rowCount,
            unique: new Set(values).size,
            nullCount: rowCount - nonNullValues.length,
          };

          if (type === 'number') {
            const nums = nonNullValues.map(Number).filter(n => !isNaN(n));
            if (nums.length > 0) {
              stats.min = Math.min(...nums);
              stats.max = Math.max(...nums);
              stats.sum = nums.reduce((a, b) => a + b, 0);
              stats.mean = stats.sum / nums.length;
              
              // Simple distribution (histogram) - 10 bins
              const min = stats.min;
              const max = stats.max;
              const range = max - min;
              if (range > 0) {
                  const binSize = range / 10;
                  const bins = Array(10).fill(0);
                  nums.forEach(n => {
                      const binIndex = Math.min(Math.floor((n - min) / binSize), 9);
                      bins[binIndex]++;
                  });
                  stats.distribution = bins.map((count, i) => ({
                      range: `${(min + i * binSize).toFixed(1)} - ${(min + (i + 1) * binSize).toFixed(1)}`,
                      count
                  }));
              }
            }
          } else {
            // Top values for categorical
            const counts: Record<string, number> = {};
            nonNullValues.forEach(v => {
                const str = String(v);
                counts[str] = (counts[str] || 0) + 1;
            });
            stats.topValues = Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([value, count]) => ({ value, count }));
          }

          columnStats.push(stats);
        });

        const datasetStats: DatasetStats = {
          rowCount,
          columnCount: headers.length,
          columns: columnStats,
          preview: results.slice(0, 5),
        };

        res.json(datasetStats);
      } catch (error) {
        console.error('Error processing data:', error);
        res.status(500).json({ error: 'Failed to process data' });
      }
}

app.post('/api/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  const fileType = req.file.originalname.split('.').pop()?.toLowerCase();

  if (fileType === 'xlsx' || fileType === 'xls') {
      try {
          const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const results = xlsx.utils.sheet_to_json(sheet);
          processData(results, res);
      } catch (error) {
          console.error('Excel processing error:', error);
          res.status(500).json({ error: 'Failed to process Excel file' });
      }
  } else {
      res.status(400).json({ error: 'Invalid file type. Please upload an Excel file.' });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, 'dist')));
    
    // Handle SPA fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
