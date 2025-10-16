const path = require('path')
const fs = require('fs')
const XLSX = require('xlsx')
require('dotenv').config();

exports.getFromDate = async (req, res, next) => {
    // this endpoint will return the date from the last entry in the user's XLSX's Messages sheet :
    const userWorkbook = XLSX.readFile(req.user.messageIdsPath);
    const messagesSheet = userWorkbook.Sheets[process.env.MESSAGES_SHEET];
    const jsonData = XLSX.utils.sheet_to_json(messagesSheet);
    const lastRow = jsonData[jsonData.length-1];
    const fromDate = new Date(lastRow.date);
    if(isNaN(fromDate.getTime())){
        return next(new Error("Invalid date in xlsx sheet"));
    }
    res.status(200).json({message:'done', fromDate:fromDate});
}