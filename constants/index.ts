export const resumes: Resume[] = [
    {
        id: "1",
        companyName: "Google",
        jobTitle: "Frontend Developer",
        imagePath: "/images/resume_01.png",
        resumePath: "/resumes/resume-1.pdf",
        feedback: {
            overallScore: 85,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
    {
        id: "2",
        companyName: "Microsoft",
        jobTitle: "Cloud Engineer",
        imagePath: "/images/resume_02.png",
        resumePath: "/resumes/resume-2.pdf",
        feedback: {
            overallScore: 55,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
    {
        id: "3",
        companyName: "Apple",
        jobTitle: "iOS Developer",
        imagePath: "/images/resume_03.png",
        resumePath: "/resumes/resume-3.pdf",
        feedback: {
            overallScore: 75,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
    {
        id: "4",
        companyName: "Google",
        jobTitle: "Frontend Developer",
        imagePath: "/images/resume_01.png",
        resumePath: "/resumes/resume-1.pdf",
        feedback: {
            overallScore: 85,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
    {
        id: "5",
        companyName: "Microsoft",
        jobTitle: "Cloud Engineer",
        imagePath: "/images/resume_02.png",
        resumePath: "/resumes/resume-2.pdf",
        feedback: {
            overallScore: 55,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
    {
        id: "6",
        companyName: "Apple",
        jobTitle: "iOS Developer",
        imagePath: "/images/resume_03.png",
        resumePath: "/resumes/resume-3.pdf",
        feedback: {
            overallScore: 75,
            ATS: {
                score: 90,
                tips: [],
            },
            toneAndStyle: {
                score: 90,
                tips: [],
            },
            content: {
                score: 90,
                tips: [],
            },
            structure: {
                score: 90,
                tips: [],
            },
            skills: {
                score: 90,
                tips: [],
            },
        },
    },
];

export const AIResponseFormat = `
      interface Feedback {
      candidateName: string; // Extract the full name of the applicant from the resume
      recommendation: "Shortlist" | "Review" | "Reject"; // Recruiter recommendation based on qualifications vs job description
      summary: string; // A 2-sentence executive summary explaining the candidate's fit, strengths, and any gaps.
      overallScore: number; // max 100, overall match score
      ATS: {
        score: number; // rate based on ATS suitability
        tips: {
          type: "good" | "improve";
          tip: string; // give 3-4 tips
        }[];
      };
      toneAndStyle: {
        score: number; // max 100
        tips: {
          type: "good" | "improve";
          tip: string; // make it a short "title" for the actual explanation
          explanation: string; // explain in detail here
        }[]; // give 3-4 tips
      };
      content: {
        score: number; // max 100
        tips: {
          type: "good" | "improve";
          tip: string; // make it a short "title" for the actual explanation
          explanation: string; // explain in detail here
        }[]; // give 3-4 tips
      };
      structure: {
        score: number; // max 100
        tips: {
          type: "good" | "improve";
          tip: string; // make it a short "title" for the actual explanation
          explanation: string; // explain in detail here
        }[]; // give 3-4 tips
      };
      skills: {
        score: number; // max 100
        tips: {
          type: "good" | "improve";
          tip: string; // make it a short "title" for the actual explanation
          explanation: string; // explain in detail here
        }[]; // give 3-4 tips
      };
    }`;

export const prepareInstructions = ({jobTitle, jobDescription}: { jobTitle: string; jobDescription: string; }) =>
    `You are an experienced recruiter and ATS (Applicant Tracking System) specialist.
      Review this resume and compare it against the job description below.
      Score each category based only on what is visible in the resume. Be direct but constructive.
      Identify the candidate's name from the resume and determine a recommendation:
      - "Shortlist": Meets most/all core requirements.
      - "Review": Has potential, but matches only partially or requires follow-up.
      - "Reject": Does not meet core requirements.
      Provide a concise 2-sentence recruiter summary.
      Target role: ${jobTitle || 'Not provided'}
      Job description: ${jobDescription || 'Not provided'}
      Provide the feedback using the following format:
      ${AIResponseFormat}
      Return the analysis as a JSON object, without any other text and without the backticks.
      Do not include any other text, markdown formatting, or comments outside the JSON.`;
