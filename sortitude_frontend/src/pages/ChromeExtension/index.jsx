import WelcomePage from '../WelcomePage';
import ServicePage from '../ServicePage';
import NotificationPage from '../NotificationPage';
import FetchingMails from '../FetchingMails';
import ChatbotComponent from '../ChatBotComponent';
import { useEffect, useState } from 'react';

const ChromeExtension = () => {
    // page id's : 
    const welcomePageId = 1;
    const servicePageId = 2;
    const loadingPageId = 3;
    const fetchingMailsId = 4;
    const chatBotId = 5;

    const btnStyle = "bg-white text-black text-base rounded-lg px-2 py-1 font-black w-32 m-auto mb-5 active:bg-gray-300 active:text-gray-800 border-gray-600 border-4 active:border-gray-800";

    // ----------------hooks
    const [currentPageId, setCurrentPageId] = useState(0);
    const [notification, setNotification] = useState('');
    const [mailSummary, setMailSummary] = useState([]);
    const [labelDetails, setLabelDetails] = useState([]);

    const [logged, setLogged] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        chrome.runtime.sendMessage({ action: "pre-check" });
    }, []);

    chrome.runtime.onMessage.addListener(async (data) => {
        try {
            console.log("Received data from background.js", data);
            setCurrentPageId(data.pageId)
            setLogged(data.isLogged);
            if(data.message){
                setMessage(data.message);
            }
            if(data.notification){
                notificationHandler(data.notification);
            }
            if(data.labelDetails){
                setLabelDetails(data.labelDetails)
            }
            if(data.pageId === servicePageId){
                setMailSummary(data.mailSummary);
            }
        } catch (err) {
            console.log(err);
        }
    });

    const logoutHandler = () => {
        chrome.runtime.sendMessage({ action: "logout" });
    }

    const notificationHandler = (message) => {
        setNotification(prev => message);
        setTimeout(() => {
            setNotification('');
        }, 3000);
    }

    return (
        <div className='relative'>
            <header className="flex justify-between m-2 mb-0 px-3">
                <div className="flex gap-2 h-fit items-center justify-center ">
                    <img src="../email.png" alt="logo" className="w-6 h-6" />
                    <h1 className="font-bold text-2xl">Sortitude</h1>
                </div>
                <div className=' h-fit'>
                    <button className={(logged ? " block " : ' hidden ') + " btn"} onClick={(e) => logoutHandler()}>
                        Logout
                    </button>
                </div>
            </header>
            <div className={'bg-black rounded-lg shadow-lg px-4 py-1 ml-5 w-3/4 absolute top-8'+ " " + (notification.length ? "block" : "hidden") }>
                <div className='flex justify-between items-start'>
                    <p className='text-lg'>
                        {notification}
                    </p>
                    <button className='bg-black border-none hover:text-gray-500 p-2 ' onClick={() => setNotification('')}> X </button>
                </div>
            </div>
            <WelcomePage
                displayPage={currentPageId === welcomePageId}
                displayNotification={notificationHandler}
            />
            <ServicePage
                displayPage={currentPageId === servicePageId}
                displayNotification={notificationHandler}
                mailSummary={mailSummary}
                labelDetails={labelDetails}
            />
            <NotificationPage
                displayPage={currentPageId === loadingPageId}
                displayNotification={notificationHandler}
                message = {message}
            />
            <ChatbotComponent
                displayPage={currentPageId === chatBotId}
                displayNotification={notificationHandler}
            />
        </div>
    )
}

export default ChromeExtension;