import {Link, useNavigate, useParams} from "react-router";
import {useEffect, useState} from "react";
import {usePuterStore} from "~/lib/puter";
import Summary from "~/components/Summary";
import ATS from "~/components/ATS";
import Details from "~/components/Details";

export const meta = () => ([
    { title: 'ResumeRank | Candidate Profile' },
    { name: 'description', content: 'Detailed recruiter-style applicant feedback' },
])

const Resume = () => {
    const { auth, isLoading, fs, kv } = usePuterStore();
    const { id } = useParams();
    const [imageUrl, setImageUrl] = useState('');
    const [resumeUrl, setResumeUrl] = useState('');
    const [jobId, setJobId] = useState('');
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        if(!isLoading && !auth.isAuthenticated) navigate(`/auth?next=/resume/${id}`);
    }, [isLoading])

    useEffect(() => {
        const loadResume = async () => {
            const resume = await kv.get(`resume:${id}`);

            if(!resume) return;

            const data = JSON.parse(resume);
            setJobId(data.jobId || '');

            const resumeBlob = await fs.read(data.resumePath);
            if(!resumeBlob) return;

            const pdfBlob = new Blob([resumeBlob], { type: 'application/pdf' });
            const resumeUrl = URL.createObjectURL(pdfBlob);
            setResumeUrl(resumeUrl);

            const imageBlob = await fs.read(data.imagePath);
            if(!imageBlob) return;
            const imageUrl = URL.createObjectURL(imageBlob);
            setImageUrl(imageUrl);

            setFeedback(data.feedback);
            console.log({resumeUrl, imageUrl, feedback: data.feedback });
        }

        loadResume();
    }, [id]);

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

    return (
        <main className="!pt-0 min-h-screen bg-gray-50 flex flex-col">
            <nav className="resume-nav bg-white shadow-sm">
                <Link to={jobId ? `/job/${jobId}` : "/"} className="back-button">
                    <img src="/icons/back.svg" alt="logo" className="w-2.5 h-2.5" />
                    <span className="text-gray-800 text-sm font-semibold">Back to Job Profile</span>
                </Link>
            </nav>
            <div className="flex flex-row w-full max-lg:flex-col-reverse flex-1">
                {/* Left side: interactive resume preview */}
                <section className="feedback-section bg-[url('/images/bg-small.svg')] bg-cover h-[100vh] sticky top-0 items-center justify-center flex">
                    {imageUrl && resumeUrl && (
                        <div className="animate-in fade-in duration-1000 gradient-border max-sm:m-0 h-[90%] max-wxl:h-fit w-fit flex items-center justify-center">
                            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="h-full block">
                                <img
                                    src={imageUrl}
                                    className="w-full h-full object-contain rounded-2xl shadow-md border border-gray-200/50"
                                    title="resume"
                                />
                            </a>
                        </div>
                    )}
                </section>
                
                {/* Right side: Recruiter assessment details */}
                <section className="feedback-section flex-1 overflow-y-auto">
                    {feedback ? (
                        <div className="flex flex-col gap-8 animate-in fade-in duration-1000">
                            {/* Candidate Summary Panel */}
                            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
                                <div className="flex justify-between items-start gap-4">
                                    <div>
                                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getRecommendationBadgeColor(feedback.recommendation)}`}>
                                            {feedback.recommendation}
                                        </span>
                                        <h2 className="text-3xl font-extrabold text-gray-900 mt-2">{feedback.candidateName || "Candidate Profile"}</h2>
                                    </div>
                                    <div className="flex flex-col items-center flex-shrink-0">
                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Match Score</span>
                                        <span className={`text-4xl font-extrabold ${
                                            feedback.overallScore > 74 ? 'text-green-600' : feedback.overallScore > 49 ? 'text-yellow-600' : 'text-red-500'
                                        }`}>
                                            {feedback.overallScore}%
                                        </span>
                                    </div>
                                </div>
                                <div className="border-t border-gray-100 pt-4">
                                    <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Recruiter Summary</h3>
                                    <p className="text-gray-650 text-sm leading-relaxed">{feedback.summary}</p>
                                </div>
                            </div>

                            <Summary feedback={feedback} />
                            <ATS score={feedback.ATS.score || 0} suggestions={feedback.ATS.tips || []} />
                            <Details feedback={feedback} />
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-20 flex-1">
                            <img src="/images/resume-scan-2.gif" className="w-[120px]" alt="scanning" />
                            <p className="text-gray-500 font-semibold mt-2">Opening candidate profile...</p>
                        </div>
                    )}
                </section>
            </div>
        </main>
    )
}
export default Resume
