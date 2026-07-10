interface Job {
    id: string;
    title: string;
    company: string;
    description: string;
    createdAt: string;
}

interface Resume {
    id: string;
    jobId: string;
    imagePath: string;
    resumePath: string;
    feedback: Feedback;
    createdAt?: string;
}

interface Feedback {
    candidateName: string;
    recommendation: "Shortlist" | "Review" | "Reject";
    summary: string;
    overallScore: number;
    ATS: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
        }[];
    };
    toneAndStyle: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    content: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    structure: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    skills: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
}
