import {type FormEvent, useState} from 'react'
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import {usePuterStore} from "~/lib/puter";
import {useNavigate} from "react-router";
import {convertPdfToImage} from "~/lib/pdf2img";
import {generateUUID} from "~/lib/utils";
import {prepareInstructions} from "../../constants";

const Upload = () => {
    const { auth, isLoading, fs, ai, kv } = usePuterStore();
    const navigate = useNavigate();
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusText, setStatusText] = useState('');
    const [file, setFile] = useState<File | null>(null);

    const handleFileSelect = (file: File | null) => {
        setFile(file);
        setStatusText('');
    }

    const handleAnalyze = async ({ jobTitle, jobDescription, file }: { jobTitle: string, jobDescription: string, file: File  }) => {
        setIsProcessing(true);

        try {
            setStatusText('Uploading your resume...');
            const uploadedFile = await fs.upload([file]);
            if(!uploadedFile) throw new Error('We could not upload this PDF. Please try again.');

            setStatusText('Preparing your review...');
            const imageFile = await convertPdfToImage(file);
            if(!imageFile.file) throw new Error('We could not read this PDF. Please choose another file.');

            const uploadedImage = await fs.upload([imageFile.file]);
            if(!uploadedImage) throw new Error('We could prepare the resume preview. Please try again.');

            const uuid = generateUUID();
            const data = {
                id: uuid,
                resumePath: uploadedFile.path,
                imagePath: uploadedImage.path,
                jobTitle, jobDescription,
                feedback: '',
            }
            await kv.set(`resume:${uuid}`, JSON.stringify(data));

            setStatusText('Reviewing key strengths and improvements...');

            const feedback = await ai.feedback(
                uploadedFile.path,
                prepareInstructions({ jobTitle, jobDescription })
            )
            if (!feedback) throw new Error('The review could not be completed. Please try again.');

            const feedbackText = typeof feedback.message.content === 'string'
                ? feedback.message.content
                : feedback.message.content[0].text;

            data.feedback = JSON.parse(feedbackText);
            await kv.set(`resume:${uuid}`, JSON.stringify(data));
            setStatusText('Your review is ready. Opening it now...');
            navigate(`/resume/${uuid}`);
        } catch (error) {
            setStatusText(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
            setIsProcessing(false);
        }
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget.closest('form');
        if(!form) return;
        const formData = new FormData(form);

        const jobTitle = formData.get('job-title') as string;
        const jobDescription = formData.get('job-description') as string;

        if(!file) {
            setStatusText('Choose a resume PDF before starting the review.');
            return;
        }

        handleAnalyze({ jobTitle, jobDescription, file });
    }

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover">
            <Navbar />

            <section className="main-section">
                <div className="page-heading py-16">
                    <h1>Review a resume</h1>
                    {isProcessing ? (
                        <>
                            <h2>{statusText}</h2>
                            <img src="/images/resume-scan.gif" className="w-full" />
                        </>
                    ) : (
                        <>
                            <h2>Upload a PDF. Add a target role only if you want a more tailored review.</h2>
                            {statusText && <p className="text-sm text-red-600">{statusText}</p>}
                        </>
                    )}
                    {!isProcessing && (
                        <form id="upload-form" onSubmit={handleSubmit} className="flex flex-col gap-4 mt-8">
                            <div className="form-div">
                                <label htmlFor="uploader">Resume PDF</label>
                                <FileUploader onFileSelect={handleFileSelect} />
                            </div>

                            <details className="w-full rounded-2xl bg-white p-4 text-left shadow-sm">
                                <summary className="cursor-pointer font-semibold text-dark-200">Add target role details (optional)</summary>
                                <div className="flex flex-col gap-4 pt-4">
                                    <div className="form-div">
                                        <label htmlFor="job-title">Target role</label>
                                        <input type="text" name="job-title" placeholder="e.g. Product Designer" id="job-title" />
                                    </div>
                                    <div className="form-div">
                                        <label htmlFor="job-description">Job description</label>
                                        <textarea rows={4} name="job-description" placeholder="Paste the job description here" id="job-description" />
                                    </div>
                                </div>
                            </details>

                            <button className="primary-button" type="submit">
                                Get resume review
                            </button>
                        </form>
                    )}
                </div>
            </section>
        </main>
    )
}
export default Upload
