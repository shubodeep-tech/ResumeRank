import {Link} from "react-router";
import {usePuterStore} from "~/lib/puter";

const Navbar = () => {
    const { auth } = usePuterStore();

    return (
        <nav className="navbar shadow-sm">
            <Link to="/">
                <p className="text-2xl font-bold text-gradient">ResumeRank</p>
            </Link>
            <div className="flex flex-row items-center gap-4">
                {auth.isAuthenticated && (
                    <>
                        <span className="text-sm font-semibold text-gray-500 max-sm:hidden">
                            {auth.user?.username}
                        </span>
                        <button 
                            onClick={auth.signOut} 
                            className="text-sm font-semibold text-red-500 hover:text-red-700 cursor-pointer border border-red-200 bg-red-50/50 hover:bg-red-50 rounded-full px-4 py-1.5 transition-all"
                        >
                            Log out
                        </button>
                    </>
                )}
            </div>
        </nav>
    )
}
export default Navbar
