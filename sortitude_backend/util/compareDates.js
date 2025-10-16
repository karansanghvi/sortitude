module.exports = (date1, date2) => {
    // the function returns true if date1 is older than or equal to date2
    const dateDifference = Date.parse(date1) - Date.parse(date2); // Date.parse returns an integer equivalent of date, (which is some sort of time)
    if (dateDifference >= 0) return true;
    return false;
}