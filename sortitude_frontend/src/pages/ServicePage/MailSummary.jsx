import { useEffect, useRef, useState } from 'react'
import dropdown from './down.png'

export default function MailSummary({ summaryList }) {

    const [showSummary, setShowSummary] = useState(false);
    const [summary, setSummary] = useState([]);

    const inputRef = useRef(null);
    const getSummary = (e) => {
        console.log("getting summary for" + inputRef.current.value);
        chrome.runtime.sendMessage({ action: "get-summary", search: inputRef.current.value });
    }

    useEffect(() => {
        setSummary(summaryList)
    }, [summaryList]);

    return (
        <div className='mx-5'>
            <div className="p-3 rounded-lg bg-slate-800 mx-auto">
                <div>
                    <button className='flex justify-between w-full px-4' onClick={() => setShowSummary(prev => !prev)}>
                        <p className='text-lg text-white'>Mail Summary</p>
                        <img src={dropdown} className={'w-6 h-6 bg-white rounded-md' + (showSummary ? ' rotate-180 ' : ' rotate-0 ')} />
                    </button>
                </div>
                <div className={'text-white mt-5 max-h-60 overflow-y-scroll ' + (showSummary ? "block" : "hidden")}>
                    <div className='flex items-start gap-1'>
                        <input type="text" ref={inputRef} className='p-1 text-lg text-black w-2/3 rounded-lg appearance-none active:appearance-none' placeholder='Search by subject' />
                        <button onClick={(e) => getSummary(e)} className='btn'>
                            Search
                        </button>
                    </div>
                    <ul className='px-4'>
                        {
                            (summary || summary?.length) ? (
                                summary.map(summ => (
                                    <li className='text-white mb-2 border-b-2 border-white'>
                                        <h2 className='font-bold text-white text-lg'>Subject : </h2>
                                        <p className='white text-base'>{summ.mail_subject}</p>
                                        <h2 className='font-bold text-white text-lg'>Summary : </h2>
                                        <p className='white text-base'>{summ.mail_summary}</p>
                                    </li>
                                ))
                            ) : (<p className='white text-lg my-8'>There are no summaries available</p>)
                        }
                    </ul>
                </div>
            </div>
        </div>
    )
}
