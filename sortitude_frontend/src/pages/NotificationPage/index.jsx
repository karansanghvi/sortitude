import { OrbitProgress } from "react-loading-indicators";

const NotificationPage = ({displayPage, message}) => {
    return (
        <div className={displayPage ? " block ": " hidden "} >
            <div className="flex flex-col justify-center items-center gap-2 mb-5">
                <p className="text-xl text-center w-full p-8">{message}</p>
                <OrbitProgress variant="track-disc" dense color="black" size="large" text="" textColor="" />
            </div>
        </div>
    )
}

export default NotificationPage;