import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { usePuterStore } from "~/lib/puter";
import Navbar from "~/components/Navbar";

const WipeApp = () => {
    const { auth, isLoading, fs, kv } = usePuterStore();
    const navigate = useNavigate();
    const [files, setFiles] = useState<FSItem[]>([]);
    const [wiping, setWiping] = useState(false);

    const loadFiles = async () => {
        try {
            const files = (await fs.readDir("./")) as FSItem[];
            setFiles(files || []);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        loadFiles();
    }, []);

    useEffect(() => {
        if (!isLoading && !auth.isAuthenticated) {
            navigate("/auth?next=/wipe");
        }
    }, [isLoading]);

    const handleDelete = async () => {
        setWiping(true);
        try {
            // Correctly await all deletions in parallel
            if (files && files.length > 0) {
                await Promise.all(files.map(file => fs.delete(file.path)));
            }
            // Clear Puter KV store (wipes both resume:* and job:*)
            await kv.flush();
            await loadFiles();
            alert("Database and storage successfully reset!");
            navigate("/");
        } catch (e) {
            alert("Failed to reset application data.");
        }
        setWiping(false);
    };

    if (isLoading) {
        return (
            <main className="bg-gray-50 min-h-screen">
                <Navbar />
                <div className="flex flex-col items-center justify-center py-24">
                    <img src="/images/resume-scan-2.gif" className="w-[120px]" alt="loading" />
                    <p className="text-gray-550 font-semibold mt-2">Checking state...</p>
                </div>
            </main>
        );
    }

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen flex flex-col pt-0">
            <Navbar />
            <section className="max-w-xl mx-auto px-4 py-16 flex flex-col items-center w-full mt-10">
                <div className="bg-white border border-gray-200 shadow-lg rounded-2xl p-8 w-full flex flex-col gap-6 text-center">
                    <div className="flex flex-col items-center gap-2">
                        <h2 className="text-3xl font-extrabold text-red-650 tracking-tight">Database Reset</h2>
                        <p className="text-sm font-semibold text-gray-500">Authenticated as: {auth.user?.username}</p>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 text-left border border-gray-150">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Stored Resources ({files.length})</p>
                        {files.length === 0 ? (
                            <p className="text-sm text-gray-500 italic">No files in cloud storage.</p>
                        ) : (
                            <div className="flex flex-col gap-1 max-h-[120px] overflow-y-auto pr-1">
                                {files.map((file) => (
                                    <div key={file.id} className="text-sm text-gray-650 truncate font-semibold">
                                        📄 {file.name}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-3">
                        <button
                            disabled={wiping}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-full cursor-pointer transition disabled:opacity-50"
                            onClick={handleDelete}
                        >
                            {wiping ? "Resetting application..." : "Wipe All App Data"}
                        </button>
                        <button
                            disabled={wiping}
                            className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold py-3 px-6 rounded-full cursor-pointer transition disabled:opacity-50"
                            onClick={() => navigate("/")}
                        >
                            Back to Dashboard
                        </button>
                    </div>
                </div>
            </section>
        </main>
    );
};

export default WipeApp;
