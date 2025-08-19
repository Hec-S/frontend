"use client";
import React, { useState, useRef, useCallback } from "react";

interface AnalysisResult {
  case: {
    overall_severity: {
      label: string;
      score: number;
    };
    damaged_parts: any[];
    safety_flags?: string[];
  };
  annotated_images: string[];
  report_pdf: string;
}

export default function Home() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string>("");
  const [stats, setStats] = useState({
    imagesProcessed: 0,
    damageDetected: "-",
    severity: "-",
    processingTime: "-"
  });
  const [showModal, setShowModal] = useState(false);
  const [modalImage, setModalImage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number>(0);

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;
    
    const validFiles = Array.from(fileList).filter(file => 
      file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024
    );
    
    if (validFiles.length !== fileList.length) {
      setError("Some files were skipped (invalid format or too large)");
      setTimeout(() => setError(""), 3000);
    }
    
    setFiles(validFiles);
    setStats(prev => ({ ...prev, imagesProcessed: validFiles.length }));
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    setStats(prev => ({ ...prev, imagesProcessed: newFiles.length }));
  };

  const submit = async () => {
    if (!files || files.length === 0) return;
    
    setLoading(true);
    setError("");
    setResult(null);
    startTimeRef.current = Date.now();
    
    try {
      const form = new FormData();
      files.forEach(f => form.append("files", f));
      
      const res = await fetch("http://localhost:8000/analyze", { 
        method: "POST", 
        body: form 
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Server error: ${res.status} ${res.statusText} - ${errorText}`);
      }
      
      const json = await res.json();
      setResult(json);
      updateStats(json);
      
    } catch (err) {
      console.error('Analysis error:', err);
      
      // Improved error messages
      let errorMessage = 'Analysis failed';
      if (err instanceof TypeError && err.message.includes('fetch')) {
        errorMessage = 'Unable to connect to AI backend. Make sure the server is running on port 8000.';
      } else if (err instanceof Error) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateStats = (analysisResult: AnalysisResult) => {
    const processingTime = ((Date.now() - startTimeRef.current) / 1000).toFixed(1) + 's';
    setStats({
      imagesProcessed: files.length,
      damageDetected: analysisResult.case.damaged_parts?.length.toString() || "0",
      severity: analysisResult.case.overall_severity?.label?.toUpperCase() || "-",
      processingTime
    });
  };

  const openImageModal = (imgPath: string) => {
    setModalImage('http://localhost:8000' + imgPath);
    setShowModal(true);
  };

  const downloadPDF = () => {
    if (result?.report_pdf) {
      const link = document.createElement('a');
      link.href = 'http://localhost:8000' + result.report_pdf;
      link.target = '_blank';
      link.download = `damage-report-${Date.now()}.pdf`;
      link.click();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Floating Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{animationDelay: '2s'}}></div>
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{animationDelay: '4s'}}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-white/25 backdrop-blur-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 rounded-2xl shadow-lg">
                  <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-30"></div>
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">AccidentAI</h1>
                <p className="text-sm text-gray-600 font-medium">Smart Vehicle Damage Assessment</p>
              </div>
            </div>
            
            <div className="hidden sm:flex items-center space-x-2 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-gray-700">System Online</span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Stats Dashboard */}
        {stats.imagesProcessed > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-xl mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                </svg>
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats.imagesProcessed}</div>
              <div className="text-sm text-gray-600 font-medium">Images Processed</div>
            </div>
            
            <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-orange-100 rounded-xl mb-4">
                <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" />
                </svg>
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats.damageDetected}</div>
              <div className="text-sm text-gray-600 font-medium">Damage Areas</div>
            </div>
            
            <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl mb-4 ${
                stats.severity === 'HIGH' ? 'bg-red-100' : 
                stats.severity === 'MEDIUM' ? 'bg-yellow-100' : 'bg-green-100'
              }`}>
                <svg className={`w-6 h-6 ${
                  stats.severity === 'HIGH' ? 'text-red-600' : 
                  stats.severity === 'MEDIUM' ? 'text-yellow-600' : 'text-green-600'
                }`} fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats.severity}</div>
              <div className="text-sm text-gray-600 font-medium">Severity Level</div>
            </div>
            
            <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-purple-100 rounded-xl mb-4">
                <svg className="w-6 h-6 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" />
                </svg>
              </div>
              <div className="text-2xl font-bold text-gray-900">{stats.processingTime}</div>
              <div className="text-sm text-gray-600 font-medium">Processing Time</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          {/* Upload Section */}
          <div className="lg:col-span-2">
            <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
              <div className="flex items-center mb-6">
                <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-3 rounded-xl mr-4">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Upload Vehicle Images</h2>
                  <p className="text-sm text-gray-600">AI-powered damage assessment</p>
                </div>
              </div>
              
              {/* Enhanced Drop Zone */}
              <div 
                className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer mb-6 transition-all duration-300 ${
                  dragOver 
                    ? 'border-blue-400 bg-blue-50 transform scale-[1.02]' 
                    : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}  
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="space-y-6">
                  <div className="relative inline-block">
                    <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto">
                      <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" />
                      </svg>
                    </div>
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl blur opacity-30"></div>
                  </div>
                  <div>
                    <p className="text-xl font-semibold text-gray-900">Drop your images here</p>
                    <p className="text-gray-600">or click to browse files</p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 text-xs">
                    <span className="bg-white/50 px-3 py-1 rounded-full text-gray-700">JPG</span>
                    <span className="bg-white/50 px-3 py-1 rounded-full text-gray-700">PNG</span>
                    <span className="bg-white/50 px-3 py-1 rounded-full text-gray-700">WEBP</span>
                    <span className="bg-white/50 px-3 py-1 rounded-full text-gray-700">Max 10MB</span>
                  </div>
                </div>
              </div>
              
              <input 
                ref={fileInputRef}
                type="file" 
                multiple 
                accept="image/*" 
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
              
              {/* File List */}
              {files.length > 0 && (
                <div className="space-y-3 mb-6">
                  <h3 className="text-sm font-semibold text-gray-900 flex items-center">
                    <svg className="w-4 h-4 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                    </svg>
                    Selected Files
                  </h3>
                  {files.map((file, index) => (
                    <div key={index} className="group flex items-center justify-between p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-white/20 hover:bg-white/80 transition-all">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                          </svg>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{file.name.length > 20 ? file.name.substring(0, 20) + '...' : file.name}</p>
                          <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => removeFile(index)}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 transition-all"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Enhanced Analyze Button */}
              <button 
                onClick={submit}
                disabled={files.length === 0 || loading}
                className="relative w-full group overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl transition-transform group-hover:scale-105 group-disabled:scale-100"></div>
                <div className={`relative bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 px-6 rounded-xl font-semibold text-lg transition-all group-hover:from-blue-700 group-hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed ${
                  loading ? 'animate-pulse' : ''
                }`}>
                  
                  {!loading ? (
                    <span className="flex items-center justify-center">
                      <svg className="w-6 h-6 mr-3" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{files.length > 0 ? `Analyze ${files.length} Image${files.length > 1 ? 's' : ''}` : 'Select Images First'}</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center">
                      <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin mr-3"></div>
                      Processing with AI...
                    </span>
                  )}
                </div>
              </button>
            </div>
          </div>
          
          {/* Results Section */}
          <div className="lg:col-span-3">
            {/* Loading State */}
            {loading && (
              <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
                <div className="animate-bounce mb-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto">
                    <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">AI Analysis in Progress</h3>
                <p className="text-gray-600 mb-6">Our advanced AI is examining your vehicle images for damage assessment...</p>
                <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-full rounded-full animate-pulse"></div>
                </div>
              </div>
            )}
            
            {/* Results Display */}
            {result && !loading && (
              <div className="space-y-6">
                
                {/* Summary Card */}
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-8 border border-white/20 hover:bg-white/30 transition-all">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center">
                      <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mr-4">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Analysis Complete</h3>
                        <p className="text-gray-600">AI assessment results</p>
                      </div>
                    </div>
                    
                    <div className="flex space-x-3">
                      <button 
                        onClick={downloadPDF}
                        className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-lg font-medium hover:from-red-600 hover:to-pink-600 transition-all transform hover:scale-105 flex items-center space-x-2"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" />
                        </svg>
                        <span>PDF Report</span>
                      </button>
                    </div>
                  </div>
                  
                  {/* Severity Badge */}
                  <div className="mb-6">
                    <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${
                      result.case.overall_severity?.label === 'high'
                        ? 'bg-red-100 text-red-800'
                        : result.case.overall_severity?.label === 'medium'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span>{result.case.overall_severity?.label?.toUpperCase()} SEVERITY</span>
                    </div>
                  </div>
                  
                  {/* Damage Score */}
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">Damage Score</span>
                      <span className="text-sm font-bold text-gray-900">{Math.round(result.case.overall_severity?.score * 100)}/100</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${
                          result.case.overall_severity?.score >= 0.7
                            ? 'bg-gradient-to-r from-red-400 to-red-600'
                            : result.case.overall_severity?.score >= 0.4
                            ? 'bg-gradient-to-r from-yellow-400 to-orange-500'
                            : 'bg-gradient-to-r from-green-400 to-green-600'
                        }`}
                        style={{ width: `${(result.case.overall_severity?.score || 0) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                
                {/* Annotated Images */}
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                    <svg className="w-5 h-5 mr-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    AI Analysis Results
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {result.annotated_images?.map((imgPath, index) => (
                      <div key={index} className="group relative cursor-pointer" onClick={() => openImageModal(imgPath)}>
                        <div className="relative overflow-hidden rounded-lg">
                          <img 
                            src={'http://localhost:8000' + imgPath} 
                            alt={`AI Analysis ${index + 1}`}
                            className="w-full h-64 object-cover transition-all group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all flex items-center justify-center">
                            <svg className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                          </div>
                          <div className="absolute top-3 left-3 bg-black bg-opacity-75 text-white px-3 py-1 rounded-full text-sm font-medium">
                            Result {index + 1}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Damage Details */}
                <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                    <svg className="w-5 h-5 mr-3 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" />
                    </svg>
                    Detailed Assessment
                  </h3>
                  
                  <div className="bg-gray-50 rounded-xl p-6 max-h-80 overflow-y-auto">
                    <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono">{JSON.stringify(result.case.damaged_parts, null, 2)}</pre>
                  </div>
                </div>
                
                {/* Safety Alerts */}
                {result.case.safety_flags && result.case.safety_flags.length > 0 && (
                  <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-2xl p-8">
                    <h3 className="text-lg font-bold text-red-900 mb-6 flex items-center">
                      <svg className="w-5 h-5 mr-3 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" />
                      </svg>
                      Safety Concerns
                    </h3>
                    
                    <div className="space-y-3">
                      {result.case.safety_flags.map((flag, index) => (
                        <div key={index} className="flex items-center space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
                          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                            <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" />
                            </svg>
                          </div>
                          <span className="font-medium text-red-900 capitalize">{flag}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Error State */}
            {error && (
              <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-2xl p-8 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-red-900 mb-2">Analysis Failed</h3>
                <p className="text-red-700 mb-6">{error}</p>
                <button 
                  onClick={() => setError("")}
                  className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-3 rounded-lg font-medium hover:from-red-600 hover:to-pink-600 transition-all transform hover:scale-105"
                >
                  <svg className="w-4 h-4 mr-2 inline" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" />
                  </svg>
                  Try Again
                </button>
              </div>
            )}
            
            {/* Empty State */}
            {!loading && !result && !error && (
              <div className="bg-white/25 backdrop-blur-sm rounded-2xl p-12 text-center border border-white/20">
                <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Ready for Analysis</h3>
                <p className="text-gray-600">Upload vehicle images to get started with AI-powered damage assessment</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Enhanced Image Modal */}
      {showModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4 transition-opacity duration-300" 
          onClick={() => setShowModal(false)}
        >
          <div className="relative max-w-6xl max-h-full" onClick={(e) => e.stopPropagation()}>
            <img src={modalImage} className="max-w-full max-h-full rounded-xl shadow-2xl" />
            <button 
              onClick={() => setShowModal(false)}
              className="absolute -top-4 -right-4 w-12 h-12 bg-white text-gray-900 rounded-full shadow-lg hover:bg-gray-100 transition-all transform hover:scale-110 flex items-center justify-center"
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
              </svg>
            </button>
            <div className="absolute bottom-4 left-4 bg-black bg-opacity-75 text-white px-4 py-2 rounded-lg backdrop-blur-sm">
              <p className="text-sm font-medium">AI Analysis Result</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
