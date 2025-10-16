import { useState } from "react";

const WelcomePage = ({ displayPage }) => {

    const [page, setPage] = useState(1);

    const btnStyle = "btn";
    return (
        <div className={displayPage ? " block " : " hidden "}>
            <div className={page === 1 ? " block " : " hidden "} >
                <h1 className="text-center text-6xl title text-black p-4 font-bold">
                    Welcome To, <br /> Sortitude
                </h1>
                <p className="whitespace-normal text-center text-xl mb-2">
                    A tool that adds a touch of<br /> magic to your everyday mails.
                </p>
                <div className="w-max flex gap-1 m-auto">
                    <button className={btnStyle} onClick={(e) => (setPage(2))}>
                        Continue
                    </button>
                </div>
            </div>
            <div className={page === 2 ? " block " : " hidden "} >
                <h1 className="pageTitle">
                    What functionalities does it provide?
                </h1>
                <ul className="mt-3 mb-6 mx-3 flex flex-col gap-1" >
                    <li className="point">Summarize your mails in two lines</li>
                    <li className="point">Deeply categorize your mails in different folders according to your prefrences</li>
                    <li className="point">Enhance your search for mails using prompt features</li>
                    <li className="point">Intelligently prioritize your emails by learning your pattern and subject of interest</li>
                </ul>
                <div className="w-max flex gap-10 m-auto">
                    <button className={btnStyle} onClick={(e) => (setPage(1))}>
                        Back
                    </button>
                    <button className={btnStyle} onClick={(e) => (setPage(3))}>
                        Next
                    </button>
                </div>
                <br />
            </div>
            <div className={page === 3 ? " block " : " hidden "} >
                <h1 className="m-3 pageTitle">
                    In order to fulfil your wishes, we require certain access rights from you
                </h1>
                <ul className="text-base mt-3 mb-6 mx-3 flex flex-col gap-1" >
                    <li className="point">To have access to read your Email ID</li>
                    <li className="point">To have access to read your Emails</li>
                    <li className="point">To have access to Create Labels</li>
                    <li className="point">To have access to Edit Labels</li>
                </ul>
                <div className="w-max flex gap-10 m-auto">
                    <button className={btnStyle} onClick={(e) => (setPage(2))}>
                        Back
                    </button>
                    <button className={btnStyle} onClick={(e) => {
                        e.target.disabled = true;
                        chrome.runtime.sendMessage({action:'authorize'});
                    }}>
                        Authorize
                    </button>
                </div>
                <br />
            </div>
        </div>
    )
}

export default WelcomePage;