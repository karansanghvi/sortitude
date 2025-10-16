const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");
const exec = require('child_process').exec;
require('dotenv').config();
const isDate = require('../../util/isDate');
const TrnUser = require("../../model/transaction/user");
const MstLabels = require("../../model/master/label")

exports.createMessageStorage = async (req, res, next) => {
  try {
    // check whether a path exists for /messages folder in the root dir.
    const messagesDirPath = path.join(__dirname, "..", "..", "messages");
    if (!fs.existsSync(messagesDirPath)) { // if the message dir is not there.
      fs.mkdirSync(messagesDirPath);
    }
    // then check whether the Folder exists for the user :
    const userFolderDirPath = path.join(messagesDirPath, `${req.user.u_id}`);
    if (!fs.existsSync(userFolderDirPath)) {// if the file does not exist.
      console.log("user folder does not exist");
      fs.mkdirSync(userFolderDirPath);
    }
    const newMessageIdsXlsxFile = path.join(userFolderDirPath, 'messageIds.xlsx');
    const newMessagesXlsxFile = path.join(userFolderDirPath, 'messages.xlsx');

    if(!fs.existsSync(newMessageIdsXlsxFile) || !fs.existsSync(newMessagesXlsxFile)){
      const messageIdsWorkbook = XLSX.utils.book_new();
      const messagesWorkbook = XLSX.utils.book_new();

      const messageIdsSheet = {};
      const messagesSheet = {};

      // Set column names (headers)
      const messageIdsColumnNames = ['id', 'threadId'];
      const messagesColumnNames = ['id','from','subject','date','body','category','isRead','isStarred','isArchived','isSpam'];

      // setting the first row with each col name : 
      messageIdsColumnNames.forEach((name, index) => {
        const cellAddr = XLSX.utils.encode_cell({r : 0, c:index});
        messageIdsSheet[cellAddr] = { v : name};
      });
      messagesColumnNames.forEach((name, index) => {
        const cellAddr = XLSX.utils.encode_cell({r : 0, c:index});
        messagesSheet[cellAddr] = { v : name};
      });

      // Defining the sheet's range : 
      messageIdsSheet['!ref'] = XLSX.utils.encode_range({
        s: {r : 0, c : 0},
        e: { r: 0, c: messageIdsColumnNames.length - 1 }
      });
      messagesSheet['!ref'] = XLSX.utils.encode_range({
        s: {r : 0, c : 0},
        e: { r: 0, c: messagesColumnNames.length - 1 }
      });

      // adding the worksheet to the work_book
      XLSX.utils.book_append_sheet(messageIdsWorkbook, messageIdsSheet, process.env.MESSAGEIDS_SHEET);
      XLSX.utils.book_append_sheet(messagesWorkbook, messagesSheet, process.env.MESSAGES_SHEET);

      // writing to them files
      XLSX.writeFile(messageIdsWorkbook, newMessageIdsXlsxFile);
      XLSX.writeFile(messagesWorkbook, newMessagesXlsxFile);
    }
    // attach file paths to the request object: which is the main objective of this middleware
    req.user.messageIdsPath = newMessageIdsXlsxFile;
    req.user.messagesPath = newMessagesXlsxFile;

    next();
  } catch (err) {
    next(err);
  }
};

exports.postStoreMessage = async (req, res, next) => {
  try {
    const newMessagesChunks = req?.body?.messageIds;
    const appendFromTop = req.user.appendFromTop;
    if(!newMessagesChunks || !newMessagesChunks.length){
      throw new Error("No messages available");
    }
    console.log(newMessagesChunks);

    const messageIdsWorkbook = XLSX.readFile(req.user.messageIdsPath);
    const messageIdsSheet = messageIdsWorkbook.Sheets[process.env.MESSAGEIDS_SHEET];
    const jsonMessages = XLSX.utils.sheet_to_json(messageIdsSheet);
    // the below line updates the sheets:
    const updatedData = [...jsonMessages, ...newMessagesChunks];
    const updatedSheet = XLSX.utils.json_to_sheet(updatedData); 
    messageIdsWorkbook.Sheets[process.env.MESSAGEIDS_SHEET] = updatedSheet
    // save the changes : 
    XLSX.writeFile(messageIdsWorkbook, req.user.messageIdsPath);
    // after adding messages to the file, updating the date for u_data_fetched
    await TrnUser.update({
      u_data_fetched : Date.now()
    },{
      where : {
        u_id : req.user.u_id,
        u_email : req.user.u_email
      }
    });
    // if everything goes well send success response
    res.status(200).json({success:true});
  } catch (err) {
    next(err);
  }
}

exports.getAfterDate = async (req, res, next) => {
  try {
    if(isDate(req.user.u_data_processed)) { // when all the past data is processed, then we start to get the latest mails.
      // get the messages.xlsx sheet, not the message Id one.
      const messagesWorkbook = XLSX.readFile(req.user.messagesPath);
      const messagesSheet = messagesWorkbook.Sheets[process.env.MESSAGES_SHEET];
      const range = XLSX.utils.decode_range(messagesSheet['!ref']);
      // because the first row contains the most recent mail;
      const firstDataRow = range.s.r + 1;
      const columnsToExtract = ['A', 'D'];
      const extractedData = {};
      columnsToExtract.forEach((col, index) => {
        const cellAddr = `${col}${firstDataRow+1}`;
        const cell = sheet[cellAddr];
        extractedData[`column${index+1}`] = cell ? cell.v : null;
      });
      console.log(extractedData);
      return res.status(200).json({
        afterDate : extractedData['column1'],
        recentMailId : extractedData['column2']
      });
    }else{
      const dateBackThreeMonths = new Date(req.user.u_created_at);
      dateBackThreeMonths.setMonth(dateBackThreeMonths.getMonth() - 3); // go back 3 months.
      return res.status(200).json({
        afterDate : dateBackThreeMonths,
        recentMailId : null
      });
    }
  } catch (err) {
    next(err);
  }
} 

exports.putMessageIdsStored = async (req, res, next) => {
  try {
    // after updating the u_data_fetched field, we then start with extracting the mails using the message id and the 
    // access token.
    // 1. get access token
    const bearerToken = req.get("Authorization");
    const accessToken = bearerToken.split(" ")[1];
    // 2. The path to message extraction script : 
    const extractionScriptPath = path.join(__dirname, '..','..', 'scripts', 'fetch_message_details.py');
    // 3. call the python program that will execute the mail extraction for the user.
    // pass the accessToken and u_id as command-line-params.
    exec(`python ${extractionScriptPath} ${accessToken} ${req.user.u_id}`, async (err, stdout, stderr) => {
      if (err) {
        console.error(err);
      } else {
        console.log("stderr : ", stderr);
        console.log("stdout : ", stdout);     
        // Update the data fetched field : 
        await TrnUser.update({
          u_data_processed : Date.now()
        }, {
          where : {
            u_id : req.user.u_id
          }
        })
        // when the program terminates/ends :
        //empty the messageIds.xlsx file.
        // Load the workbook
        const workbook = XLSX.readFile(req.user.messageIdsPath);
        const sheet = workbook.Sheets[process.env.MESSAGEIDS_SHEET];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });  // `header: 1` returns a 2D array, including headers
        const headers = jsonData[0];
        console.log("The headers in stored : ", headers);
        const newData = [headers];  // Keep only the header row
        const newSheet = XLSX.utils.aoa_to_sheet(newData);
        workbook.Sheets[process.env.MESSAGEIDS_SHEET] = newSheet;
        XLSX.writeFile(workbook, req.user.messageIdsPath);
        // After that, creating the labels : 

      }
    });

    res.status(200).json({success:true});
  } catch (err) {
    next(err);
  }
} 

exports.getIsProcessed = async (req, res, next) => {
  try {
    console.log("in get data processed");
    
    if(!isDate(req.user.u_data_processed)) {
      return res.status(200).json({processed : false});
    }
    return res.status(200).json({processed : true});

  } catch (err) {
    next(err)
  }
}