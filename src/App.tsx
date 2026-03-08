/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { DatasetStats } from './types';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [stats, setStats] = useState<DatasetStats | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload file');
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError('Failed to process file. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleReset = () => {
    setStats(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
              D
            </div>
            <span className="font-semibold text-lg tracking-tight">DataDash</span>
          </div>
          <a 
            href="https://github.com" 
            target="_blank" 
            rel="noreferrer"
            className="text-sm text-slate-500 hover:text-indigo-600 transition-colors"
          >
            Documentation
          </a>
        </div>
      </header>

      <main className="py-12">
        <AnimatePresence mode="wait">
          {!stats ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              <div className="text-center mb-8 max-w-md mx-auto px-6">
                <h1 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">
                  Visualize your data in seconds
                </h1>
                <p className="text-lg text-slate-500">
                  Upload an Excel file to instantly generate interactive charts, statistics, and insights.
                </p>
              </div>
              <FileUpload 
                onUpload={handleUpload} 
                isUploading={isUploading} 
                error={error} 
              />
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Dashboard stats={stats} onReset={handleReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

