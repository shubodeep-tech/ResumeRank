import type { Route } from "./+types/job";
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import Toast, { type ToastMessage } from "~/components/Toast";
import {usePuterStore} from "~/lib/puter";
import {Link, useNavigate, useParams} from "react-router";
import {useCallback, useEffect, useState} from "react";
import {convertPdfToImage} from "~/lib/pdf2img";
import {generateUUID} from "~/lib/utils";
import {prepareInstructions} from "../../constants";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "ResumeRank | Screen Applicants" },
  ];
}

interface ProcessingFile {
  name: string;
  status: 'pending' | 'uploading_pdf' | 'reading_pdf' | 'uploading_preview' | 'analyzing' | 'completed' | 'failed';
  error?: string;
}

export default function JobDetails() {
  const { id } = useParams();
  const { auth, kv, fs, ai, isLoading } = usePuterStore();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [candidates, setCandidates] = useState<Resume[]>([]);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [processingQueue, setProcessingQueue] = useState<ProcessingFile[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((toastId: string) => {
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== toastId));
  }, []);

  const showToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    setToasts((currentToasts) => [
      ...currentToasts,
      { ...toast, id: generateUUID() },
    ].slice(-3));
  }, []);

  useEffect(() => {
    if(!isLoading && !auth.isAuthenticated) navigate(`/auth?next=/job/${id}`);
  }, [isLoading, auth.isAuthenticated]);

  const loadJob = async () => {
    setLoadingJob(true);
    try {
      const kvJob = await kv.get(`job:${id}`);
      if (kvJob) {
        setJob(JSON.parse(kvJob) as Job);
      } else {
        setJob(null);
      }
    } catch (e) {
      console.error(e);
    }
    setLoadingJob(false);
  };

  const loadCandidates = async () => {
    setLoadingCandidates(true);
    try {
      const kvResumes = (await kv.list('resume:*', true)) as KVItem[];
      const parsedResumes = kvResumes?.map((item) => JSON.parse(item.value) as Resume) || [];
      // Filter resumes for this jobId
      const filtered = parsedResumes.filter((r) => r.jobId === id);
      // Sort candidates by match score descending
      filtered.sort((a, b) => b.feedback.overallScore - a.feedback.overallScore);
      setCandidates(filtered);
    } catch (e) {
      console.error(e);
    }
    setLoadingCandidates(false);
  };

  useEffect(() => {
    if (auth.isAuthenticated && id) {
      loadJob();
      loadCandidates();
    }
  }, [auth.isAuthenticated, id]);

  const handleFilesSelect = async (files: File[]) => {
    if (!job) return;

    // Add files to the processing queue
    const newItems: ProcessingFile[] = files.map(file => ({
      name: file.name,
      status: 'pending'
    }));
    setProcessingQueue(prev => [...prev, ...newItems]);

    // Process files one by one
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      const updateFileStatus = (status: ProcessingFile['status'], error?: string) => {
        setProcessingQueue(prev => prev.map(item => 
          item.name === file.name ? { ...item, status, error } : item
        ));
      };

      try {
        updateFileStatus('uploading_pdf');
        const uploadedFile = await fs.upload([file]);
        if (!uploadedFile) throw new Error("Could not upload PDF file to storage.");

        updateFileStatus('reading_pdf');
        const imageResult = await convertPdfToImage(file);
        if (!imageResult.file) throw new Error(imageResult.error || "Could not generate PDF image preview.");

        updateFileStatus('uploading_preview');
        const uploadedImage = await fs.upload([imageResult.file]);
        if (!uploadedImage) throw new Error("Could not upload preview image to storage.");

        updateFileStatus('analyzing');
        const feedback = await ai.feedback(
          uploadedFile.path,
          prepareInstructions({ jobTitle: job.title, jobDescription: job.description })
        );

        if (!feedback) throw new Error("AI screening analysis failed.");

        const feedbackText = typeof feedback.message.content === 'string'
          ? feedback.message.content
          : feedback.message.content[0].text;

        const parsedFeedback = JSON.parse(feedbackText) as Feedback;

        const resumeId = generateUUID();
        const data: Resume = {
          id: resumeId,
          jobId: job.id,
          resumePath: uploadedFile.path,
          imagePath: uploadedImage.path,
          feedback: parsedFeedback,
          createdAt: new Date().toISOString()
        };

        await kv.set(`resume:${resumeId}`, JSON.stringify(data));
        updateFileStatus('completed');
        showToast({
          title: 'Screening complete',
          description: `${file.name} has been added to the applicant rankings.`,
          tone: 'success',
        });

        // Reload candidates list to update dashboard
        loadCandidates();
      } catch (err) {
        console.error("Error screening candidate", err);
        updateFileStatus('failed', err instanceof Error ? err.message : 'Screening failed');
        showToast({
          title: 'Screening failed',
          description: `${file.name} could not be screened. Please try again.`,
          tone: 'error',
        });
      }
    }
  };

  const getRecommendationBadgeColor = (rec: "Shortlist" | "Review" | "Reject") => {
    switch (rec) {
      case "Shortlist":
        return "bg-badge-green text-badge-green-text border-green-200";
      case "Review":
        return "bg-badge-yellow text-badge-yellow-text border-yellow-250";
      case "Reject":
        return "bg-badge-red text-badge-red-text border-red-205";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (loadingJob) {
    return (
      <main className="bg-gray-50 min-h-screen">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-24">
          <img src="/images/resume-scan-2.gif" className="w-[120px]" alt="loading" />
          <p className="text-gray-550 font-semibold mt-2">Loading job details...</p>
        </div>
      </main>
    );
  }

  if (!job) {
    return (
      <main className="bg-gray-50 min-h-screen">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
          <h2 className="text-3xl font-bold text-gray-850">Job Role Not Found</h2>
          <p className="text-gray-600">The requested job role does not exist or has been deleted.</p>
          <Link to="/" className="primary-button w-fit mt-6 px-6 py-2.5 font-semibold">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-gray-50 min-h-screen flex flex-col pt-0">
      <Navbar />

      <div className="fixed right-4 top-20 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:right-6 sm:top-24">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} onDismiss={dismissToast} />
        ))}
      </div>

      <div className="flex flex-1 flex-col lg:flex-row w-full mt-10 overflow-hidden">
        {/* Left Side: Job Description Details */}
        <section className={`lg:w-1/3 bg-white border-r border-gray-250 p-6 flex flex-col transition-all duration-300 ${isSidebarOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="flex justify-between items-center mb-4">
            <Link to="/" className="text-sm font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
              All Jobs
            </Link>
            <button 
              onClick={() => setIsSidebarOpen(false)} 
              className="lg:hidden text-gray-500 hover:text-gray-700 font-semibold"
            >
              Hide JD
            </button>
          </div>

          <div className="mb-6">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-2.5 py-1 rounded">Role Profile</span>
            <h2 className="text-2xl font-bold text-gray-900 mt-3">{job.title}</h2>
            <p className="text-md font-semibold text-gray-500 mt-1">{job.company}</p>
          </div>

          <div className="flex-1 overflow-y-auto">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-2">Job Description</h3>
            <div className="text-gray-600 text-sm whitespace-pre-line leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-150 max-h-[45vh] lg:max-h-none overflow-y-auto">
              {job.description}
            </div>
          </div>
        </section>

        {/* Right Side: Resume Ranking and Upload Queue */}
        <section className="flex-1 p-6 md:p-8 flex flex-col gap-6 overflow-y-auto">
          {/* Dashboard Header Bar */}
          <div className="flex justify-between items-center w-full gap-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsSidebarOpen(true)} 
                className={`lg:hidden border border-gray-200 bg-white rounded-lg p-2 shadow-sm text-gray-750 hover:bg-gray-50 ${isSidebarOpen ? 'hidden' : 'block'}`}
              >
                Show Job Desc
              </button>
              <h2 className="text-3xl font-extrabold text-gray-900">Applicant Rankings</h2>
            </div>
            <div className="text-sm text-gray-500 font-semibold">
              Candidates Screened: <strong className="text-gray-900">{candidates.length}</strong>
            </div>
          </div>

          {/* Batch File Uploader */}
          <div className="w-full">
            <FileUploader onFilesSelect={handleFilesSelect} />
          </div>

          {/* Processing Queue Progress Indicators */}
          {processingQueue.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col gap-4 animate-in slide-in-from-top duration-300">
              <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                  </span>
                  Screening Progress
                </h3>
                <button 
                  onClick={() => setProcessingQueue([])} 
                  className="text-xs text-gray-400 hover:text-gray-600 font-semibold"
                >
                  Clear Log
                </button>
              </div>
              <div className="flex flex-col gap-3 max-h-[160px] overflow-y-auto pr-2">
                {processingQueue.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-sm">
                    <span className="text-gray-700 font-medium truncate max-w-xs md:max-w-md">{item.name}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.status === 'pending' && <span className="text-gray-405 font-semibold bg-gray-50 px-2 py-0.5 rounded text-xs">Waiting</span>}
                      {item.status === 'uploading_pdf' && <span className="text-blue-500 font-semibold animate-pulse text-xs">Uploading PDF...</span>}
                      {item.status === 'reading_pdf' && <span className="text-blue-500 font-semibold animate-pulse text-xs">Converting PDF...</span>}
                      {item.status === 'uploading_preview' && <span className="text-blue-500 font-semibold animate-pulse text-xs">Uploading preview...</span>}
                      {item.status === 'analyzing' && <span className="text-purple-600 font-bold animate-pulse text-xs">AI Screening...</span>}
                      {item.status === 'completed' && <span className="text-green-600 font-bold bg-green-50 border border-green-150 px-2.5 py-0.5 rounded-full text-xs">Screened</span>}
                      {item.status === 'failed' && (
                        <span className="text-red-650 font-bold bg-red-50 border border-red-150 px-2.5 py-0.5 rounded-full text-xs" title={item.error}>
                          Failed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Candidate Table */}
          <div className="bg-white rounded-2xl border border-gray-250 shadow-sm overflow-hidden flex flex-col w-full">
            {loadingCandidates ? (
              <div className="flex flex-col items-center justify-center py-16">
                <img src="/images/resume-scan-2.gif" className="w-[80px]" alt="loading" />
                <p className="text-gray-500 text-sm font-medium">Sorting candidate matches...</p>
              </div>
            ) : candidates.length === 0 ? (
              <div className="py-20 text-center flex flex-col items-center gap-3 px-4">
                <img src="/icons/ats-warning.svg" className="w-12 h-12 opacity-30" alt="empty" />
                <h4 className="text-lg font-bold text-gray-800">No applicants screened yet</h4>
                <p className="text-gray-500 text-sm max-w-sm font-medium">
                  Drop candidate resume PDFs above to run AI screening and rank candidates based on match scores.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      <th className="py-4 px-6 text-center w-16">Rank</th>
                      <th className="py-4 px-6">Candidate Name</th>
                      <th className="py-4 px-6">Match Score</th>
                      <th className="py-4 px-6">Recommendation</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((candidate, index) => {
                      const score = candidate.feedback.overallScore;
                      return (
                        <tr 
                          key={candidate.id} 
                          className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
                        >
                          <td className="py-4 px-6 text-center">
                            <span className={`inline-flex items-center justify-center size-7 rounded-full font-bold text-sm ${
                              index === 0 
                                ? "bg-amber-100 text-amber-800" 
                                : index === 1 
                                ? "bg-slate-200 text-gray-700" 
                                : index === 2 
                                ? "bg-orange-100 text-orange-850" 
                                : "text-gray-500"
                            }`}>
                              {index + 1}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <p className="font-bold text-gray-900">{candidate.feedback.candidateName || "Candidate"}</p>
                            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-sm">{candidate.feedback.summary || "No summary provided."}</p>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <span className={`text-sm font-bold ${
                                score > 74 
                                  ? "text-green-600" 
                                  : score > 49 
                                  ? "text-yellow-600" 
                                  : "text-red-500"
                              }`}>
                                {score}%
                              </span>
                              <div className="w-24 bg-gray-150 h-2 rounded-full overflow-hidden hidden sm:block">
                                <div 
                                  className={`h-full rounded-full ${
                                    score > 74 
                                      ? "bg-green-500" 
                                      : score > 49 
                                      ? "bg-yellow-500" 
                                      : "bg-red-500"
                                  }`} 
                                  style={{ width: `${score}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getRecommendationBadgeColor(candidate.feedback.recommendation)}`}>
                              {candidate.feedback.recommendation}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <Link 
                              to={`/resume/${candidate.id}`} 
                              className="inline-flex items-center justify-center bg-gray-100 hover:bg-blue-600 hover:text-white text-gray-800 text-xs font-bold px-4 py-2 rounded-lg transition"
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
