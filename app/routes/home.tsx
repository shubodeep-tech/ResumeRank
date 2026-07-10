import type { Route } from "./+types/home";
import Navbar from "~/components/Navbar";
import {usePuterStore} from "~/lib/puter";
import {Link, useNavigate} from "react-router";
import {useEffect, useState} from "react";
import {generateUUID} from "~/lib/utils";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "ResumeRank | Recruiter Dashboard" },
    { name: "description", content: "Screen and rank candidates against job descriptions." },
  ];
}

export default function Home() {
  const { auth, kv, isLoading } = usePuterStore();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form states
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if(!isLoading && !auth.isAuthenticated) navigate('/auth?next=/');
  }, [isLoading, auth.isAuthenticated]);

  const loadData = async () => {
    setLoadingData(true);
    try {
      const kvJobs = (await kv.list('job:*', true)) as KVItem[];
      const parsedJobs = kvJobs?.map((item) => JSON.parse(item.value) as Job) || [];
      // Sort jobs by created date descending
      parsedJobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setJobs(parsedJobs);

      const kvResumes = (await kv.list('resume:*', true)) as KVItem[];
      const parsedResumes = kvResumes?.map((item) => JSON.parse(item.value) as Resume) || [];
      setResumes(parsedResumes);
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    }
    setLoadingData(false);
  };

  useEffect(() => {
    if (auth.isAuthenticated) {
      loadData();
    }
  }, [auth.isAuthenticated]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle || !company || !jobDescription) {
      setErrorMsg("All fields are required.");
      return;
    }

    const uuid = generateUUID();
    const newJob: Job = {
      id: uuid,
      title: jobTitle,
      company,
      description: jobDescription,
      createdAt: new Date().toISOString(),
    };

    try {
      await kv.set(`job:${uuid}`, JSON.stringify(newJob));
      setJobTitle("");
      setCompany("");
      setJobDescription("");
      setErrorMsg("");
      setShowCreateForm(false);
      loadData();
    } catch (err) {
      setErrorMsg("Failed to create job posting. Please try again.");
    }
  };

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen">
      <Navbar />

      <section className="main-section max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-row max-sm:flex-col justify-between items-center w-full gap-4 mb-8">
          <div className="max-sm:text-center">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-gray-900 !text-gradient">
              Jobs Dashboard
            </h1>
            <p className="text-lg text-gray-600 mt-2 font-medium">
              Select a role to view screened applicants or rank new candidates.
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="primary-button w-fit text-lg font-semibold px-6 py-3 cursor-pointer"
          >
            {showCreateForm ? "Cancel" : "Add New Role"}
          </button>
        </div>

        {showCreateForm && (
          <div className="w-full gradient-border mb-8 animate-in fade-in duration-500">
            <form onSubmit={handleCreateJob} className="bg-white rounded-2xl p-6 md:p-8 flex flex-col gap-6 w-full">
              <h2 className="text-2xl font-bold text-gray-800">Add a New Role</h2>
              {errorMsg && <p className="text-sm text-red-650 font-semibold">{errorMsg}</p>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                <div className="form-div">
                  <label htmlFor="job-title" className="text-sm font-semibold text-gray-700">Job Title</label>
                  <input
                    type="text"
                    id="job-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer"
                    className="mt-1 border border-gray-200"
                  />
                </div>
                <div className="form-div">
                  <label htmlFor="company" className="text-sm font-semibold text-gray-700">Company Name</label>
                  <input
                    type="text"
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Google"
                    className="mt-1 border border-gray-200"
                  />
                </div>
              </div>

              <div className="form-div w-full">
                <label htmlFor="job-description" className="text-sm font-semibold text-gray-700">Job Description</label>
                <textarea
                  id="job-description"
                  rows={6}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste core requirements, qualifications, and responsibilities here..."
                  className="mt-1 border border-gray-200"
                />
              </div>

              <div className="flex gap-4 self-end">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-6 py-2 rounded-full border border-gray-300 text-gray-700 font-semibold cursor-pointer hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-button w-fit px-8 py-2 font-semibold"
                >
                  Create Role
                </button>
              </div>
            </form>
          </div>
        )}

        {loadingData ? (
          <div className="flex flex-col items-center justify-center py-12">
            <img src="/images/resume-scan-2.gif" className="w-[120px]" alt="loading" />
            <p className="text-gray-500 font-medium mt-2">Loading active roles...</p>
          </div>
        ) : (
          <div className="w-full">
            {jobs.length === 0 ? (
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-12 text-center border border-gray-200/50 shadow-sm flex flex-col items-center gap-4">
                <img src="/icons/info.svg" className="w-16 h-16 opacity-40 animate-pulse" alt="info" />
                <h3 className="text-xl font-bold text-gray-800">No active job roles yet</h3>
                <p className="text-gray-600 max-w-md font-medium">
                  Create your first job posting to start uploading resumes and ranking candidates against it.
                </p>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="primary-button w-fit mt-2 px-6 py-2.5 font-semibold text-sm"
                >
                  Create your first role
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                {jobs.map((job) => {
                  const jobApplicants = resumes.filter((r) => r.jobId === job.id);
                  const shortlists = jobApplicants.filter(
                    (r) => r.feedback?.recommendation === "Shortlist"
                  ).length;

                  return (
                    <Link
                      key={job.id}
                      to={`/job/${job.id}`}
                      className="bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300 rounded-2xl p-6 border border-gray-150 flex flex-col justify-between min-h-[180px] shadow-sm cursor-pointer group"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                            {job.title}
                          </h3>
                          <span className="text-xs text-gray-400 font-medium">
                            {new Date(job.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-500 font-semibold text-sm mt-1">{job.company}</p>
                      </div>

                      <div className="flex flex-row gap-4 mt-6 pt-4 border-t border-gray-100 items-center justify-between text-sm">
                        <div className="flex gap-4">
                          <span className="text-gray-600 font-medium">
                            Applicants: <strong className="text-gray-950 font-bold">{jobApplicants.length}</strong>
                          </span>
                          {jobApplicants.length > 0 && (
                            <span className="text-green-600 font-medium">
                              Shortlisted: <strong className="text-green-700 font-bold">{shortlists}</strong>
                            </span>
                          )}
                        </div>
                        <span className="text-blue-500 font-bold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                          View details
                          <svg className="w-4 h-4 animate-in duration-300 slide-in-from-left-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-center mt-12 mb-6">
          <Link to="/wipe" className="text-xs font-semibold text-red-400 hover:text-red-600 hover:underline">
            Database Settings & Reset Data
          </Link>
        </div>
      </section>
    </main>
  );
}
