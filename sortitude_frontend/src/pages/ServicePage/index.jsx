import { useRef, useState } from "react";
import MailSummary from "./MailSummary";

const ServicePage = ({ displayPage, mailSummary, labelDetails }) => {
    // categorizer handler : 
    const categorizeMails = (e) => {
        chrome.runtime.sendMessage({ action: "categorize" });
    }
    const summarizeMails = (e) => {
        chrome.runtime.sendMessage({ action: "summarize"});
    }
    return (
        <div className={displayPage ? " block " : " hidden "} >
            <div id="services" style={{width:'500px'}}>

                <div className="flex items-start justify-start">
                    <button id="segregate" class="btn ml-5" onClick={(e) => categorizeMails(e)}>Categorize Mails</button>
                    <button id="summarize" class="btn ml-5 h-fit" onClick={(e) => summarizeMails(e)}>Summarize Emails</button>
                    {/* <select name="n_mails" onChange={(e) => onChangeHandler(e)} id="" className="text-black p-2 h-fit text-lg " ref={dropdownRef}>
                        <option  className="text-black" value="5">5</option>
                        <option  className="text-black" value="15">15</option>
                        <option  className="text-black" value="20">20</option>
                        <option  className="text-black" value="all">All</option>
                        <option  className="text-black" value='custom'>Custom</option>
                    </select>
                    <input type="number" ref={inputRef} className={"text-black text-lg w-20 m-0 p-1 h-fit border-none ml-2 " + (displayInput ? "block" : 'hidden')}  name='customvalue' /> */}
                </div>

                <MailSummary summaryList={mailSummary} />

            </div>
        </div>
    )
}

export default ServicePage;