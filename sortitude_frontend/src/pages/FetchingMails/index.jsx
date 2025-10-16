
const FetchingMails = ({displayPage}) => {
    return (
        <div className={displayPage ? " block ": " hidden "} >
            Fetching Mails.
        </div>
    )
}

export default FetchingMails;