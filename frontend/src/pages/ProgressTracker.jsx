import React, { useState, useEffect, useContext } from 'react';
import { AuthContext, API_URL } from '../context/AuthContext';
import { Camera, Image as ImageIcon, Eye, EyeOff, ShieldCheck, Scale, Award, Sparkles, RefreshCw, ChevronRight, FileText } from 'lucide-react';

export default function ProgressTracker() {
  const { getHeaders } = useContext(AuthContext);
  const [history, setHistory] = useState([]);
  const [weeksToGoal, setWeeksToGoal] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  
  // Upload inputs
  const [photoType, setPhotoType] = useState('front');
  const [isPrivate, setIsPrivate] = useState(true);
  const [preview, setPreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  // Comparison selector states
  const [beforeDate, setBeforeDate] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [compareAngle, setCompareAngle] = useState('front');

  const fetchProgressHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/progress/history`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history);
        setWeeksToGoal(data.weeksToGoal);
        
        // Auto-select dates for comparison
        if (data.history.length > 0) {
          // Newest date is the default "current"
          setCurrentDate(data.history[0].date);
          // Oldest date is the default "before"
          setBeforeDate(data.history[data.history.length - 1].date);
        }
      }
    } catch (err) {
      console.error('Error fetching progress history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgressHistory();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      setPreview(reader.result);
    };
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!preview) return;

    setUploading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/progress/upload`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          image: preview,
          photoType,
          isPrivate
        })
      });

      if (res.ok) {
        setPreview(null);
        setImageFile(null);
        await fetchProgressHistory();
      } else {
        const errData = await res.json();
        throw new Error(errData.msg || 'Upload failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handlePrivacyToggle = async (date, currentPrivate) => {
    try {
      const res = await fetch(`${API_URL}/progress/toggle-privacy`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ date, isPrivate: !currentPrivate })
      });
      if (res.ok) {
        fetchProgressHistory();
      }
    } catch (err) {
      console.error('Error toggling privacy', err);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white">
        <div className="flex flex-col items-center space-y-4">
          <RefreshCw className="w-12 h-12 text-cyan-500 animate-spin" />
          <span className="text-lg font-semibold tracking-wider">Syncing Visual Progress Data...</span>
        </div>
      </div>
    );
  }

  // Find selected before/current dates entries
  const beforeEntry = history.find(h => h.date === beforeDate);
  const currentEntry = history.find(h => h.date === currentDate);
  const latestAnalysis = history[0]?.analysis;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-darkBg text-gray-900 dark:text-white transition-colors duration-300 pb-16 print:bg-white print:text-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8 print:pt-0">
        
        {/* Title Header */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-6 print:hidden">
          <div className="space-y-1 text-center md:text-left">
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-500 to-emerald-500 bg-clip-text text-transparent">
              AI Visual Progress Analysis
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              Securely log progress photos to track postures, body fat distribution, and receive AI-driven fitness recommendations.
            </p>
          </div>

          {history.length > 0 && (
            <button
              onClick={handlePrintReport}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl border border-gray-300/50 dark:border-gray-750 text-sm font-semibold transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Generate Print Report</span>
            </button>
          )}
        </div>

        {/* PRINT ONLY Header */}
        <div className="hidden print:block text-center space-y-2 pb-6 border-b border-gray-300">
          <h1 className="text-3xl font-bold">FitMate AI Transformation Report</h1>
          <p className="text-sm text-gray-600">Generated on {new Date().toLocaleDateString()}</p>
        </div>

        {/* Dashboard Grid 1: Goal Weeks & General Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:grid-cols-3">
          <div className="glass-panel-light dark:glass-panel p-5 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block font-bold mb-1">Time to Goal Weight</span>
            <span className="text-xl font-bold text-cyan-500">{weeksToGoal}</span>
          </div>

          <div className="glass-panel-light dark:glass-panel p-5 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block font-bold mb-1">Current Progress Score</span>
            <span className="text-xl font-bold text-emerald-500">
              {latestAnalysis?.progressScore ? `${latestAnalysis.progressScore} / 100` : 'Log benchmark'}
            </span>
          </div>

          <div className="glass-panel-light dark:glass-panel p-5 rounded-2xl border border-gray-200/50 dark:border-gray-800/50 shadow-md text-center">
            <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider block font-bold mb-1">Total Visual Improvement</span>
            <span className="text-xl font-bold text-purple-400">
              {latestAnalysis?.percentageImprovement ? `+${latestAnalysis.percentageImprovement}%` : 'Benchmark pending'}
            </span>
          </div>
        </div>

        {/* main layout column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* UPLOADER & TIMELINE (LHS) */}
          <div className="lg:col-span-5 space-y-8 print:hidden">
            
            {/* Photo Uploader Widget */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-5">
              <h3 className="text-lg font-bold flex items-center space-x-2">
                <Camera className="text-cyan-500 w-5 h-5" />
                <span>Upload Progress Angle</span>
              </h3>

              <form onSubmit={handleUpload} className="space-y-4">
                {/* Angle choice */}
                <div>
                  <label className="text-xs text-gray-400 font-bold block mb-1">Photo Angle</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['front', 'side', 'back'].map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setPhotoType(type)}
                        className={`py-2 rounded-xl text-xs font-semibold capitalize border transition-all ${
                          photoType === type
                            ? 'bg-cyan-500 text-white border-cyan-500'
                            : 'bg-white/40 dark:bg-black/10 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-800'
                        }`}
                      >
                        {type} View
                      </button>
                    ))}
                  </div>
                </div>

                {/* File picker */}
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-800 rounded-2xl p-6 text-center hover:border-cyan-500/50 transition-colors relative">
                  {preview ? (
                    <div className="space-y-2">
                      <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-xl object-cover" />
                      <button
                        type="button"
                        onClick={() => setPreview(null)}
                        className="text-xs text-rose-500 font-semibold hover:underline"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer space-y-2 block">
                      <ImageIcon className="w-10 h-10 mx-auto text-gray-400 animate-pulse" />
                      <div className="text-sm font-semibold text-gray-600 dark:text-gray-300">Choose a progress photo</div>
                      <div className="text-[10px] text-gray-400">PNG or JPG file up to 5MB</div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Privacy setup */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="privacy-check"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="rounded text-cyan-500 focus:ring-cyan-500 w-4 h-4 bg-transparent border-gray-300 dark:border-gray-800"
                  />
                  <label htmlFor="privacy-check" className="text-xs text-gray-600 dark:text-gray-300 flex items-center space-x-1">
                    <span>Keep photos private in my gallery</span>
                  </label>
                </div>

                {error && (
                  <div className="text-xs text-rose-500 text-center font-semibold bg-rose-500/10 p-2 rounded-lg">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploading || !preview}
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>AI Scanning Image...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 animate-pulse" />
                      <span>Upload & Run AI Scan</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Photo Timeline Gallery List */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6 max-h-[500px] overflow-y-auto">
              <h3 className="text-lg font-bold">Progress Timeline</h3>
              
              {history.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Upload body photos to establish your transformation timeline.
                </div>
              ) : (
                <div className="space-y-6">
                  {history.map((entry) => (
                    <div key={entry.date} className="border-b border-gray-100 dark:border-gray-800 pb-4 last:border-none last:pb-0">
                      <div className="flex justify-between items-center mb-3">
                        <span className="font-bold text-sm text-cyan-500">{new Date(entry.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                        <button
                          onClick={() => handlePrivacyToggle(entry.date, entry.isPrivate)}
                          className="flex items-center space-x-1 text-[10px] text-gray-500 dark:text-gray-400 hover:text-cyan-500"
                        >
                          {entry.isPrivate ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Private</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-cyan-500" />
                              <span className="text-cyan-500">Public</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Small thumbnails row */}
                      <div className="grid grid-cols-3 gap-2">
                        {['front', 'side', 'back'].map(angle => (
                          <div key={angle} className="relative aspect-square rounded-xl bg-gray-200 dark:bg-gray-900 border border-gray-300/50 dark:border-gray-800/50 overflow-hidden group flex items-center justify-center">
                            {entry[angle] ? (
                              <img
                                src={`http://localhost:5005${entry[angle]}`}
                                alt={`${angle} view`}
                                className="w-full h-full object-cover transition-transform group-hover:scale-110"
                              />
                            ) : (
                              <span className="text-[10px] text-gray-400 capitalize font-medium">{angle}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* SIDE-BY-SIDE COMPARATIVE & AI ANALYSIS (RHS) */}
          <div className="lg:col-span-7 space-y-8 print:col-span-12">
            
            {/* Side by side Comparator */}
            <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6 print:border-none print:shadow-none">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-100 dark:border-gray-800 pb-4 gap-4 print:hidden">
                <h3 className="text-lg font-bold">Side-by-Side Comparison</h3>
                
                {/* Selector controllers */}
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <select
                    value={beforeDate}
                    onChange={(e) => setBeforeDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  >
                    {history.map(h => (
                      <option key={h.date} value={h.date}>Before: {h.date}</option>
                    ))}
                  </select>

                  <select
                    value={currentDate}
                    onChange={(e) => setCurrentDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  >
                    {history.map(h => (
                      <option key={h.date} value={h.date}>Current: {h.date}</option>
                    ))}
                  </select>

                  <select
                    value={compareAngle}
                    onChange={(e) => setCompareAngle(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  >
                    <option value="front">Front View</option>
                    <option value="side">Side View</option>
                    <option value="back">Back View</option>
                  </select>
                </div>
              </div>

              {/* Photos Comparison Panel */}
              {history.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-400 text-sm border border-dashed border-gray-300 dark:border-gray-800 rounded-2xl">
                  Upload body photos to display side-by-side progression.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {/* Before */}
                  <div className="space-y-2">
                    <span className="text-xs text-gray-500 font-bold block text-center">Before ({beforeDate})</span>
                    <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-900 rounded-2xl border border-gray-300/50 dark:border-gray-800/50 overflow-hidden flex items-center justify-center shadow-md">
                      {beforeEntry?.[compareAngle] ? (
                        <img
                          src={`http://localhost:5005${beforeEntry[compareAngle]}`}
                          alt="Before photo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-gray-400 italic">Angle not uploaded</span>
                      )}
                    </div>
                  </div>

                  {/* Current */}
                  <div className="space-y-2">
                    <span className="text-xs text-cyan-500 font-bold block text-center">Current ({currentDate})</span>
                    <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-900 rounded-2xl border border-cyan-500/20 dark:border-cyan-500/10 overflow-hidden flex items-center justify-center shadow-md">
                      {currentEntry?.[compareAngle] ? (
                        <img
                          src={`http://localhost:5005${currentEntry[compareAngle]}`}
                          alt="Current photo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-gray-400 italic">Angle not uploaded</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* AI analysis progress reports card */}
            {latestAnalysis && (
              <div className="glass-panel-light dark:glass-panel p-6 rounded-3xl border border-gray-200/50 dark:border-gray-800/50 shadow-xl space-y-6 print:border-none print:shadow-none">
                <h3 className="text-lg font-bold flex items-center space-x-2">
                  <ShieldCheck className="text-cyan-500 w-5 h-5 animate-pulse" />
                  <span>AI Body Transformation Scan</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                    <span className="font-bold text-xs text-cyan-500 block mb-1">Fat Loss Progression</span>
                    <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{latestAnalysis.fatLossProgress}</p>
                  </div>
                  
                  <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                    <span className="font-bold text-xs text-cyan-500 block mb-1">Waist Contours & Reduction</span>
                    <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{latestAnalysis.waistReduction}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                    <span className="font-bold text-xs text-emerald-500 block mb-1">Posture Alignment</span>
                    <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{latestAnalysis.postureImprovements}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                    <span className="font-bold text-xs text-purple-400 block mb-1">Muscle Tone & Density</span>
                    <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{latestAnalysis.muscleDevelopment}</p>
                  </div>
                </div>

                {/* transformation report overall block */}
                <div className="p-4 rounded-xl bg-white/40 dark:bg-black/10 border border-gray-200 dark:border-gray-800">
                  <span className="font-bold text-xs text-orange-500 block mb-1">Overall Body Transformation</span>
                  <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">{latestAnalysis.overallTransformation}</p>
                </div>

                {/* AI Coaching recommendations highlights */}
                <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-start space-x-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h5 className="font-bold text-xs text-emerald-500 uppercase tracking-wider">Coach AI Recommendations</h5>
                    <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300">
                      {latestAnalysis.recommendations}
                    </p>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
