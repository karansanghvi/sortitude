import { useState } from 'react'
import dropdown from './down.png'
export default function LabelDetails({labelDetails}) {
    const [showSummary, setShowSummary] = useState(false);

    return (
        <div className="p-3 rounded-lg bg-slate-800 w-4/5 ml-5 mb-5">
            <div>
                <button className='flex justify-between w-full px-4' onClick={() => setShowSummary(prev => !prev)}>
                    <p className='text-lg text-white'>Mail Summary</p>
                    <img src={dropdown} className={'w-6 h-6 bg-white rounded-md' + (showSummary ? ' rotate-180 ' : ' rotate-0 ')} />
                </button>
            </div>
            <div className={'text-white mt-5 max-h-60 overflow-y-scroll ' + (showSummary ? "block" : "hidden")}>

                <ul className='px-4'>
                    {
                        (summaryList.length) ? (
                            summaryList.map(summ => (
                                <li className='text-white mb-2 border-b-2 border-white'>
                                    <h2 className='font-bold text-white text-lg'>Subject : </h2>
                                    <p className='white text-base'>{summ.mail_subject}</p>
                                    <h2 className='font-bold text-white text-lg'>Summary : </h2>
                                    <p className='white text-base'>{summ.mail_summary}</p>
                                </li>
                            ))
                        ) : ''
                    }
                </ul>   
            </div>
        </div>
    )
}
